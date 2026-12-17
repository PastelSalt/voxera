# PLAN-B-06 — Response Submission, Atomic Capacity Engine, E2EE Envelope Storage & Isolated Email Receipts

**Status:** Planned  
**Target Phase:** Phase 1 (Core Public Submit & Capacity) → Phase 2 (E2EE Envelopes & Isolated Receipts)  
**Dependencies:** `PLAN-B-01`, `PLAN-B-03`, `PLAN-B-04`, `PLAN-B-05`, `PLAN-F-06.md`  
**References:** [`PLAN-B-00.md`](PLAN-B-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§3, 8.1, 8.4, 9, 10, 12 (FR-004, FR-007–008, FR-015, FR-018), 16.1

---

## 1. Module Goal & Boundaries

Serve accountless public assessment configurations, execute atomic capacity-enforced and idempotent response submissions (both plaintext/server-validated and strict E2EE ciphertext envelopes), issue submission confirmations, and handle optional email receipts in complete architectural isolation from response contents.

| In Scope | Out of Scope |
|---|---|
| `encrypted_responses`, `submission_receipts`, `idempotency_keys`, `receipt_delivery_records` | Membership & credential issuance (`PLAN-B-05`) |
| `/api/v1/public/assessments/{slug}` (`GET`), `/submit` (`POST`), `/receipt` (`POST`) | Creator analytics & decryption UI (`PLAN-B-08`) |
| Atomic `response_capacity` enforcement & auto-closure | Live session code lookup & broadcasting (`PLAN-B-09`) |
| Isolated email receipt queue & 24h email-address TTL purge job | |

---

## 2. Neon PostgreSQL Data Model & Strict Isolation

| Table | Key Columns (PostgreSQL Types) | Constraints & Indexes |
|---|---|---|
| `encrypted_responses` | `id` (`uuid` PK), `assessment_id` (`uuid` FK → `assessments.id` cascade), `respondent_user_id` (`uuid` nullable FK → `users.id` — **MUST BE NULL unless `participation_mode = 'identified'`**), `is_encrypted` (`boolean`), `encryption_key_version` (`int` nullable), `payload_json` (`jsonb` — ciphertext envelope if `is_encrypted`, or validated answer map if non-E2EE), `score_total` (`numeric(10,2)` nullable), `submitted_at` (`timestamptz`) | **NO `membership_id`, NO `invitation_credential_id`, NO `email`!** `INDEX(assessment_id, submitted_at)` |
| `idempotency_keys` | `id` (`uuid` PK), `assessment_id` (`uuid`), `key_hash` (`varchar(64)`), `payload_hash` (`varchar(64)`), `reference_code` (`varchar(32)`), `status_code` (`int`), `expires_at` (`timestamptz`), `created_at` | `UNIQUE(assessment_id, key_hash)`, auto-pruned after `72h` |
| `submission_receipts` | `id` (`uuid` PK), `assessment_id` (`uuid`), `reference_code` (`varchar(32)`), `submitted_at` (`timestamptz`), `receipt_requested` (`boolean` default `false`) | `UNIQUE(reference_code)` — **NO FK to `encrypted_responses.id`** |
| `receipt_delivery_records` | `id` (`uuid` PK), `assessment_id` (`uuid`), `reference_code` (`varchar(32)`), `recipient_email_encrypted` (`text` nullable — wiped on TTL), `status` (`varchar(24)` `'queued' \| 'sent' \| 'failed'`), `sent_at` (`timestamptz` nullable), `purge_after` (`timestamptz`), `created_at` | **Completely isolated from `encrypted_responses`**; `INDEX(purge_after)` |

### Mandatory Data Separation & Fail-Closed Invariants

1. **DB Check / Service Guard:** `encrypted_responses.respondent_user_id` MUST be `NULL` whenever `assessments.participation_mode` is `'anonymous_visible_membership'` or `'fully_anonymous'`.
2. **Fail-Closed E2EE Gate:** If `assessment_configurations.e2ee_enabled === true`, `POST /submit` **rejects (`422`)** any request missing a valid `{ ciphertext, iv, auth_tag, ephemeral_public_key, key_version }` envelope—never storing plaintext answers on an encrypted assessment.
3. **Isolated Receipt Storage:** `receipt_delivery_records` stores **no** `response_id` FK and **no** submitted answers; a scheduled cleanup command sets `recipient_email_encrypted = NULL` / deletes rows past `purge_after` (e.g., 24h after delivery).

---

## 3. REST API Endpoint Inventory & Contracts

| Method | Path | Middleware | Request Validation / Headers | Success / Error Matrix |
|---|---|---|---|---|
| `GET` | `/api/v1/public/assessments/{slug}` | `throttle:public-read` | — | `200` sanitized public config, questions, `e2ee_enabled`, `encryption_public_key`, schedule state (`open \| scheduled \| closed \| full`) \| `404` |
| `POST` | `/api/v1/public/assessments/{slug}/submit` | `throttle:public-submit`, `anonymous.privacy` | Header `Idempotency-Key` (UUID required); optional `Authorization: Bearer <submission_token>`; validated answers or E2EE envelope | `201 { reference_code, submitted_at }` \| `200` idempotent replay \| `401`/`403` missing/bad token \| `409` capacity full / token consumed / payload mismatch \| `422` validation \| `429` |
| `POST` | `/api/v1/public/assessments/{slug}/receipt` | `throttle:public-submit`, `anonymous.privacy` | `{ reference_code, email }` | `202 { status: 'queued' }` \| `404` unknown ref \| `409` receipt already sent \| `422` \| `429` |

---

## 4. Transactional Atomic Submission Workflow

Inside `DB::transaction(...)` with `lock_timeout = 3000ms`:

1. **Validate Schedule & Mode:** Load assessment + config; verify `status === 'published'`, `starts_at <= now()`, and `ends_at === null || ends_at > now()` (`409` otherwise).
2. **Idempotency Check:** Compute `key_hash = hash('sha256', idempotencyKey)` and `payload_hash = hash('sha256', canonicalPayload)`.
   - Attempt insert or `lockForUpdate()` lookup on `idempotency_keys`:
   - If existing row found: if `payload_hash` matches, immediately return `200 { reference_code, submitted_at, replayed: true }` without incrementing counters; if `payload_hash` differs, abort `409` (`idempotency_conflict`).
3. **Consume Unlinked Token (when restricted / visible-membership):**
   - Atomic `UPDATE unlinked_submission_tokens SET consumed_at = NOW() WHERE assessment_id = ? AND token_hash = ? AND consumed_at IS NULL AND expires_at > NOW()`.
   - `0` affected rows → abort `401`/`409`.
4. **Atomic Capacity Increment (Single-Statement Guard):**
   - Execute:
     ```sql
     UPDATE assessments
     SET accepted_responses_count = accepted_responses_count + 1
     WHERE id = ?
       AND status = 'published'
       AND (ends_at IS NULL OR ends_at > NOW())
       AND (? IS NULL OR accepted_responses_count < ?)
     RETURNING accepted_responses_count;
     ```
   - `0` affected rows → abort `409` (`capacity_reached` or `assessment_closed`).
   - If `accepted_responses_count === response_capacity`, transition `assessments.status = 'closed'`, `closed_at = NOW()` in the same transaction.
5. **Validate Payload & Persist:**
   - If `e2ee_enabled`: verify ciphertext envelope schema & `key_version` match.
   - Else: run `QuestionTypeRegistry` answer validator (`PLAN-B-04`) and optional scoring (`PLAN-B-08`).
   - Insert `encrypted_responses` (with `submitted_at` coarsened in anonymous modes if configured), `submission_receipts` (`reference_code`), and `idempotency_keys`.
6. **Commit** and return `201 { reference_code, submitted_at }`.

---

## 5. Defensive Programming, Security & Concurrency Specification

1. **Zero-Overshoot Concurrency:** Conditional atomic SQL `UPDATE ... WHERE accepted_responses_count < response_capacity` guarantees 100 concurrent requests against capacity `50` accept **at most 50** responses even under high PostgreSQL concurrency.
2. **Idempotent Retry Safety:** Network drops after commit followed by client retry return `200` with the original `reference_code` without consuming a second capacity slot.
3. **Receipt Privacy & Anti-Spam:** `POST /receipt` allows at most 1 receipt request per `reference_code` (`submission_receipts.receipt_requested` flag flips atomically) to prevent attackers from turning `/receipt` into an email-bombing relay, and never exposes `reference_code` validation to enumerate answers.
4. **No Plaintext Logging:** Request body validation errors on `/submit` must scrub user-submitted answer text from logs.

---

## 6. Target Laravel File & Module Map (`server/`)

```text
server/app/
├── Http/Controllers/Api/V1/
│   ├── PublicAssessmentController.php
│   ├── PublicSubmissionController.php
│   └── PublicReceiptController.php
└── Modules/Responses/
    ├── Console/PruneExpiredReceiptsCommand.php
    ├── Jobs/SendSubmissionReceiptEmailJob.php
    ├── Models/
    │   ├── EncryptedResponse.php
    │   ├── IdempotencyKey.php
    │   ├── SubmissionReceipt.php
    │   └── ReceiptDeliveryRecord.php
    ├── Requests/
    │   ├── SubmitResponseRequest.php
    │   └── RequestReceiptRequest.php
    └── Services/
        ├── ResponseSubmissionService.php
        ├── E2eeEnvelopeValidator.php
        └── ReceiptIsolationService.php
```

---

## 7. Verification & Automated Test Matrix

1. **Atomic Capacity Concurrency (`@group pgsql`):** Assessment with `response_capacity = 5` receiving 10 parallel/sequential requests → exactly 5 succeed (`201`), 5 fail (`409`), `accepted_responses_count === 5`, and `status === 'closed'`.
2. **Idempotent Replay vs. Conflict:** Retry identical payload with same `Idempotency-Key` → returns `200` and count remains `1`; send *different* payload with same `Idempotency-Key` → returns `409`.
3. **Fail-Closed E2EE Enforcement:** Send plaintext `answers` to an `e2ee_enabled = true` assessment → assert `422` rejection and `0` rows inserted.
4. **Strict Separation Audit:** Submit anonymous response and request email receipt → assert `encrypted_responses` has `respondent_user_id = null` and zero FK/email columns; run `PruneExpiredReceiptsCommand` → verify `recipient_email_encrypted` is purged.
5. **Expired / Scheduled Window Rejections:** Submit before `starts_at` or 1 second after `ends_at` → assert `409`.
