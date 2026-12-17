# PLAN-B-05 — Participation Eligibility, Visible Membership & Anonymous Credential Engine

**Status:** Planned  
**Target Phase:** Phase 2 (Core Privacy & Unlinkable Eligibility Architecture)  
**Dependencies:** `PLAN-B-01`, `PLAN-B-03`, `PLAN-F-04.md`, `PLAN-F-06.md`  
**References:** [`PLAN-B-00.md`](PLAN-B-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§1.3, 3.2–3.4, 8.2–8.4, 10.4, 12 (FR-009, FR-012–014), 16.1

---

## 1. Module Goal & Boundaries

Solve Voxera's primary engineering objective (`PROJECT-SPECS.md` §1.3): verify participant eligibility, track visible membership status (`Pending` / `Submitted`) when configured, and prevent duplicate participation **without allowing creators, org admins, or database queries to link an anonymous response to a participant identity**.

| In Scope | Out of Scope |
|---|---|
| `assessment_memberships`, `invitation_credentials`, `unlinked_submission_tokens` | Response ciphertext storage & atomic `response_capacity` (`PLAN-B-06`) |
| Creator roster & CSV bulk import (`/api/v1/assessments/{id}/memberships`, `/invitations`) | Public questionnaire config & email receipt delivery (`PLAN-B-06`) |
| Two-phase credential redemption (`/api/v1/public/assessments/{slug}/verify`) | |
| Atomic `participant_capacity` enforcement & invitation revocation | |

---

## 2. Neon PostgreSQL Data Model & Strict Privacy Separation

| Table | Key Columns (PostgreSQL Types) | Constraints & Indexes |
|---|---|---|
| `assessment_memberships` | `id` (`uuid` PK), `assessment_id` (`uuid` FK → `assessments.id` cascade), `participant_identifier` (`varchar(255)` e.g. student ID or email), `display_label` (`varchar(160)`), `status` (`varchar(24)` `'pending' \| 'submitted' \| 'revoked'`), `invited_at` (`timestamptz`), `submitted_bucket_at` (`timestamptz` nullable — **coarsened to hour/15-min bucket**), `timestamps` | `UNIQUE(assessment_id, participant_identifier)`, `INDEX(assessment_id, status)` |
| `invitation_credentials` | `id` (`uuid` PK), `assessment_id` (`uuid` FK → `assessments.id` cascade), `membership_id` (`uuid` nullable FK → `assessment_memberships.id` cascade — `null` in `fully_anonymous` restricted mode), `credential_hash` (`varchar(64)` HMAC-SHA256), `status` (`varchar(24)` `'active' \| 'redeemed' \| 'revoked' \| 'expired'`), `expires_at` (`timestamptz` nullable), `redeemed_at` (`timestamptz` nullable), `created_at` | `UNIQUE(assessment_id, credential_hash)`, `INDEX(assessment_id, status)` |
| `unlinked_submission_tokens` | `id` (`uuid` PK), `assessment_id` (`uuid` FK → `assessments.id` cascade), `token_hash` (`varchar(64)`), `expires_at` (`timestamptz`), `consumed_at` (`timestamptz` nullable), `created_at` | **NO `membership_id`, NO `invitation_credential_id`, NO `user_id`!** `UNIQUE(token_hash)` |

### Mandatory Privacy Separation Invariants

1. **Zero Link Columns:** `unlinked_submission_tokens` and `encrypted_responses` (`PLAN-B-06`) **never** contain `membership_id`, `invitation_credential_id`, or `participant_identifier`.
2. **Timing-Correlation Resistance:**
   - `submitted_bucket_at` on `assessment_memberships` is rounded/bucketed (e.g., 15-minute window) rather than storing exact second/millisecond parity with `encrypted_responses.created_at`.
   - `encrypted_responses.created_at` in anonymous modes is likewise coarsened or jittered in creator-facing views so sorting by timestamp cannot match membership redemption order.
3. **One-Way Credential Hashing:** Raw invitation codes are generated cryptographically (`random_bytes(24)`), returned once to the creator/invitee, and stored only as keyed `HMAC-SHA256(code, APP_KEY)` in `invitation_credentials.credential_hash`.
4. **Upgrade Path to Blind Signatures:** `CredentialVerificationService` abstracts token issuance behind a clean interface so RSA/Ed25519 blind-signature verification (`PROJECT-SPECS.md` §10.4) can replace or augment server-mediated two-phase token decoupling without changing API routes.

---

## 3. REST API Endpoint Inventory & Contracts

| Method | Path | Middleware / Policy | Request Validation | Success / Error Matrix |
|---|---|---|---|---|
| `GET` | `/api/v1/assessments/{id}/memberships` | `auth:sanctum`, Policy `view` | Query: `status`, `q`, `page` | `200` roster statuses (`pending`/`submitted`/`revoked` ONLY — never response links) |
| `POST` | `/api/v1/assessments/{id}/memberships` | `auth:sanctum`, Policy `update` | Single or batch `memberships[]` (max `5,000`), enforces `participant_capacity` | `201` (returns generated one-time credentials once) \| `409` capacity exceeded \| `422` |
| `GET` / `POST` / `DELETE` | `/api/v1/assessments/{id}/invitations` | `auth:sanctum`, Policy `update` | Batch generate anonymous credentials (`count <= 1000`) or revoke `{ credential_id }` | `201`/`204` \| `409` capacity / already redeemed |
| `POST` | `/api/v1/public/assessments/{slug}/verify` | `throttle:public-submit`, `anonymous.privacy` | `{ credential_code }` (timing-safe lookup) | `200 { submission_token, expires_at }` (short-lived 30m TTL) \| `401` invalid \| `409` redeemed \| `410` expired/revoked |

---

## 4. Two-Phase Redemption Workflow

1. **Creator Issues Eligibility:** Creator imports 4 students (`A, B, C, D`) into an `anonymous_visible_membership` assessment → server inserts 4 `assessment_memberships` (`pending`) and 4 hashed `invitation_credentials` (`active`), returning plaintext invite links/codes once.
2. **Participant Verifies (`POST /verify`):**
   - Inside a DB transaction, lock matching `invitation_credentials` row via `lockForUpdate()`.
   - Reject if `status === 'redeemed'` (`409`), `'revoked'` or `'expired'` (`410`), or assessment closed (`409`).
   - Mark `invitation_credentials.status = 'redeemed'` and linked `assessment_memberships.status = 'submitted'` (setting bucketed `submitted_bucket_at`).
   - Mint a fresh random `submission_token`, store only `hash(submission_token)` + `assessment_id` + `expires_at` in `unlinked_submission_tokens` (with **zero** reference back to the membership or credential), and commit.
3. **Participant Submits (`PLAN-B-06`):** Participant presents `submission_token` to `POST /submit`, which consumes `unlinked_submission_tokens` atomically without knowing *which* member A–D minted it.

---

## 5. Defensive Programming, Security & Concurrency Specification

1. **Atomic Credential Redemption (`lockForUpdate()`):** Two concurrent tabs submitting the same invitation code cannot mint two submission tokens; PostgreSQL row lock guarantees the second tab receives `409`.
2. **Atomic Participant Capacity Check:** Issuing memberships/credentials locks the parent `assessments` row (`lockForUpdate()`) and ensures `issued_credentials_count + batch_size <= participant_capacity` (`409` if exceeded).
3. **Timing-Safe Lookup & Uniform Error Codes:** Compute HMAC-SHA256 before DB lookup; keep missing-code error responses (`401`) indistinguishable from malformed codes.
4. **No IP / Device Fingerprinting (`PROJECT-SPECS.md` §8.4):** Never enforce duplicate prevention via IP address or browser fingerprint; enforce exclusively via server-side one-time credential redemption and idempotency keys.

---

## 6. Target Laravel File & Module Map (`server/`)

```text
server/app/
├── Http/Controllers/Api/V1/
│   ├── MembershipController.php
│   └── PublicVerificationController.php
└── Modules/Participation/
    ├── Models/
    │   ├── AssessmentMembership.php
    │   ├── InvitationCredential.php
    │   └── UnlinkedSubmissionToken.php
    ├── Requests/
    │   ├── StoreMembershipsRequest.php
    │   ├── IssueInvitationsRequest.php
    │   └── VerifyCredentialRequest.php
    ├── Resources/MembershipResource.php
    └── Services/
        ├── MembershipRosterService.php
        └── CredentialVerificationService.php
```

---

## 7. Verification & Automated Test Matrix

1. **Two-Phase Unlinkable Flow:** Issue credential for Student A → `POST /verify` returns `submission_token` and marks Student A `submitted` → inspect `unlinked_submission_tokens` schema/rows to assert zero `membership_id` or `credential_id` columns/values exist.
2. **Concurrent Double-Redemption Guard:** Fire simultaneous `/verify` calls with same credential → assert exactly one `200` and one `409`.
3. **Participant Capacity Enforcement:** Set `participant_capacity = 3`, issue 2, attempt to issue 2 more → assert `409` rollback with count staying at 2.
4. **Revocation & Expiration:** Revoke pending credential → `/verify` returns `410`; attempt to revoke already-redeemed credential → returns `409`.
5. **Timing Bucket Test:** Verify `submitted_bucket_at` is coarsened (e.g., `seconds === 0` and `minute % 15 === 0`).
