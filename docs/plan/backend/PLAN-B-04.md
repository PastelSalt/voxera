# PLAN-B-04 — Questionnaire Builder Schema, Question Definitions & Extensible Validation Engine

**Status:** Planned  
**Target Phase:** Phase 1 (Core Builder & 14 Types) → Phase 3 (Question Bank & Weighted Scoring)  
**Dependencies:** `PLAN-B-01`, `PLAN-B-03`, `PLAN-F-05.md`, `PLAN-F-07.md`  
**References:** [`PLAN-B-00.md`](PLAN-B-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§4, 12 (FR-003, FR-006), 16, 17

---

## 1. Module Goal & Boundaries

Persist assessment sections, per-assessment question configurations, and reusable `question_bank` definitions; validate all **14 extensible question types** (both at authoring time and submission time); enforce acyclic conditional visibility graphs; and handle secure file-attachment uploads with MIME magic-byte checks and EXIF stripping.

| In Scope | Out of Scope |
|---|---|
| `question_bank`, `assessment_sections`, `assessment_questions`, `response_attachments` | Assessment publish/close state machine (`PLAN-B-03`) |
| `/api/v1/questions/*` & `/api/v1/assessments/{id}/sections` | Immutable template snapshots (`PLAN-B-07`) |
| Server-side schema validator & answer validator for all 14 question types | E2EE response payload storage (`PLAN-B-06`) |
| Conditional visibility DAG validator & attachment upload presigning | |

---

## 2. Neon PostgreSQL Data Model & Constraints

| Table | Key Columns (PostgreSQL Types) | Constraints & Indexes |
|---|---|---|
| `question_bank` | `id` (`uuid` PK), `creator_id` (`uuid` FK → `users.id`), `organization_id` (`uuid` nullable), `title` (`varchar(500)`), `description` (`text` nullable), `question_type` (`varchar(40)`), `default_options_json` (`jsonb` default `'[]'`), `default_validation_json` (`jsonb` default `'{}'`), `tags` (`jsonb` default `'[]'`), `archived_at` (`timestamptz` nullable), `timestamps` | `INDEX(creator_id, archived_at)`, GIN index on `tags` (`pgsql`) |
| `assessment_sections` | `id` (`uuid` PK), `assessment_id` (`uuid` FK → `assessments.id` cascade), `parent_section_id` (`uuid` nullable FK → `assessment_sections.id` cascade), `title` (`varchar(200)`), `description` (`text` nullable), `display_order` (`int`), `timestamps` | `INDEX(assessment_id, display_order)` |
| `assessment_questions` | `id` (`uuid` PK), `assessment_id` (`uuid` FK → `assessments.id` cascade), `section_id` (`uuid` FK → `assessment_sections.id` cascade), `source_question_id` (`uuid` nullable FK → `question_bank.id` nullOnDelete), `question_key` (`varchar(64)`), `title` (`varchar(500)`), `description` (`text` nullable), `question_type` (`varchar(40)`), `is_required` (`boolean` default `false`), `display_order` (`int`), `options_json` (`jsonb` default `'[]'`), `validation_rules_json` (`jsonb` default `'{}'`), `default_value_json` (`jsonb` nullable), `conditional_visibility_json` (`jsonb` nullable), `scoring_config_json` (`jsonb` nullable), `weight` (`numeric(6,2)` default `1.00`), `timestamps` | `UNIQUE(assessment_id, question_key)`, `INDEX(assessment_id, section_id, display_order)` |
| `response_attachments` | `id` (`uuid` PK), `assessment_id` (`uuid` FK), `storage_key` (`varchar(255)`), `original_filename` (`varchar(255)`), `mime_type` (`varchar(120)`), `size_bytes` (`bigint`), `sha256` (`varchar(64)`), `exif_stripped` (`boolean`), `expires_at` (`timestamptz` nullable), `created_at` | Zero FK to `users` or `assessment_memberships`; orphaned unsubmitted uploads auto-pruned after `24h` |

---

## 3. REST API Endpoint Inventory & Contracts

| Method | Path | Auth / Policy | Request Validation | Success / Error Matrix |
|---|---|---|---|---|
| `GET` | `/api/v1/questions` | `auth:sanctum` | Query: `q`, `type`, `tag`, `include_archived` | `200` paginated Question Bank definitions + usage counts |
| `POST` | `/api/v1/questions` | `auth:sanctum` | Type-specific schema via `QuestionSchemaValidator` | `201` \| `422` |
| `PATCH` | `/api/v1/questions/{id}` | `auth:sanctum`, Policy `update` | Validated definition update (does not silently rewrite published assessments) | `200` \| `403` \| `422` |
| `DELETE` | `/api/v1/questions/{id}` | `auth:sanctum`, Policy `delete` | Blocks hard delete if referenced by templates/assessments (`409` → suggest archive) | `204` \| `409` |
| `PUT` | `/api/v1/assessments/{id}/sections` | `auth:sanctum`, Policy `updateDraft` | Ordered tree of sections + questions + `version` lock | `200` \| `409` published/stale \| `422` DAG cycle / invalid type |
| `POST` | `/api/v1/public/assessments/{slug}/attachments` | `throttle:public-submit` | Multipart/presigned upload: max `10MB`, allowlist MIME + magic-byte verify | `201 { attachment_id, filename, size_bytes }` \| `413` \| `415` \| `422` |

---

## 4. Extensible 14-Type Schema & Validation Engine

Implement a strategy registry (`QuestionTypeRegistry`) mapping each `QuestionType` enum case to `(1) AuthoringSchemaValidator` and `(2) ParticipantAnswerValidator`:

| Type Key | Authoring Rules | Submission Answer Rules |
|---|---|---|
| `multiple_choice` | `>= 2` unique non-empty option IDs/labels | Single valid option ID (or non-empty `other_text` if `allow_other`) |
| `multiple_select` | `>= 2` options, optional `min_select <= max_select` | Array of unique valid option IDs matching min/max bounds |
| `short_answer` | Optional `min_length`, `max_length` (`<= 500`), `pattern_preset` | Trimmed string matching length & regex preset |
| `long_answer` | Optional `min_length`, `max_length` (`<= 10000`) | String within bounds |
| `true_false` | Fixed `true` / `false` labels | Strict boolean |
| `yes_no_na` | Optional custom labels | Enum `'yes' \| 'no' \| 'na'` |
| `rating_scale` | `max_rating` (`3..10`), icon/label style | Integer `1..max_rating` |
| `likert_scale` | `3..7` ordered scale points | Valid scale point key |
| `linear_scale` | Integer `min < max` (span `<= 20`) | Integer within `[min, max]` |
| `dropdown` | `>= 2` unique options | Single valid option ID |
| `checkbox` | Label text | Boolean (`true` required if `is_required`) |
| `date` | Optional `min_date <= max_date` | ISO `YYYY-MM-DD` within bounds |
| `ranking` | `>= 2` items (`<= 20`) | Exact permutation of all option IDs |
| `file_attachment` | Allowed MIME categories, `max_mb` (`<= 25`), `max_files` (`<= 5`) | Valid uploaded `attachment_id`s matching assessment & MIME rules |

---

## 5. Defensive Programming, Security & Concurrency Specification

1. **Acyclic Conditional Visibility DAG Validator:** Before saving sections/questions or publishing, build a directed graph of `conditional_visibility_json.trigger_question_key -> question_key`. Reject any self-reference, missing target key, forward-reference (trigger appearing *after* target), or cycle with `422`.
2. **File Attachment Security:**
   - Validate actual file bytes (`finfo` magic bytes), never trusting client `Content-Type` or filename extension.
   - Strip EXIF/GPS metadata on uploaded images (JPEG/PNG/WebP) before storing in private object storage (`ResponseAttachmentService`).
   - Store files outside `public/` under random UUID keys; serve authorized downloads via short-lived signed routes with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
   - Scheduled cleanup job deletes orphan `response_attachments` never linked to a submitted response after `24h`.
3. **Authoring Size Caps:** Enforce max `50` sections and `200` questions per assessment (`422`) to prevent memory exhaustion during validation/rendering.

---

## 6. Target Laravel File & Module Map (`server/`)

```text
server/app/
├── Enums/QuestionType.php
├── Http/Controllers/Api/V1/
│   ├── QuestionBankController.php
│   ├── AssessmentBuilderController.php
│   └── PublicAttachmentController.php
└── Modules/Assessments/
    ├── Models/
    │   ├── QuestionBankItem.php
    │   ├── AssessmentSection.php
    │   ├── AssessmentQuestion.php
    │   └── ResponseAttachment.php
    ├── Requests/
    │   ├── SyncSectionsRequest.php
    │   └── StoreQuestionBankRequest.php
    └── Services/
        ├── QuestionTypeRegistry.php
        ├── ConditionalVisibilityValidator.php
        ├── ReadinessValidator.php
        └── AttachmentSanitizerService.php
```

---

## 7. Verification & Automated Test Matrix

1. **All 14 Question Types Round-Trip:** Sync sections containing all 14 types → pass authoring validation → run answer validator for valid and invalid answers on every type.
2. **Conditional DAG Cycle Rejection:** Submit Q1 depending on Q2 and Q2 depending on Q1 (or Q1 depending on later Q2) → assert `422` cycle/order error.
3. **Post-Publish Builder Lock:** Attempt `PUT /assessments/{id}/sections` on a `published` assessment → assert `409`.
4. **Attachment Magic-Byte & EXIF Guard:** Upload `.jpg` containing fake executable bytes → assert `415`/`422`; upload valid JPEG with EXIF GPS tags → assert stored image has EXIF stripped.
5. **Question Bank Delete Protection:** Attempt `DELETE /questions/{id}` while linked to an assessment → assert `409` prompting archive.
