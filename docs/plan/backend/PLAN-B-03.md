# PLAN-B-03 — Assessment Lifecycle, Scheduling, Publishing State Machine & Capacity Configuration

**Status:** Partially Scaffolded (`AssessmentStatus` and `ParticipationMode` enums exist; tables, state machine, endpoints & scheduler planned)  
**Target Phase:** Phase 1 (Core Assessments) → Phase 2 (Privacy Config & E2EE Key Binding)  
**Dependencies:** `PLAN-B-01`, `PLAN-B-02`, `PLAN-F-04.md`, `PLAN-F-05.md`  
**References:** [`PLAN-B-00.md`](PLAN-B-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§3, 6, 8, 12 (FR-002, FR-005, FR-008–010), 17

---

## 1. Module Goal & Boundaries

Own the Assessment aggregate root, per-assessment configuration (`participation_mode`, `execution_mode`, `response_capacity`, `participant_capacity`, schedule window, encryption public-key snapshot), URL slug reservation, lifecycle state transitions, optimistic concurrency locking, and scheduled auto-open/close automation.

| In Scope | Out of Scope |
|---|---|
| `assessments` & `assessment_configurations` tables | Question/section CRUD & 14 type schemas (`PLAN-B-04`) |
| Creator CRUD (`/api/v1/assessments/*`, `publish`, `close`, `duplicate`) | Eligible membership roster & invitation tokens (`PLAN-B-05`) |
| State machine (`draft` → `scheduled`/`published` → `closed` → `archived`) | Public response submission & atomic increments (`PLAN-B-06`) |
| Scheduled Artisan job (`assessments:sync-schedule`) | |

---

## 2. Neon PostgreSQL Data Model & Constraints

| Table | Key Columns (PostgreSQL Types) | Constraints & Indexes |
|---|---|---|
| `assessments` | `id` (`uuid` PK), `creator_id` (`uuid` FK → `users.id`), `organization_id` (`uuid` nullable FK), `template_version_id` (`uuid` nullable FK), `title` (`varchar(200)`), `slug` (`varchar(100)`), `description` (`text` nullable), `execution_mode` (`varchar(24)` `'structured' \| 'live'`), `participation_mode` (`varchar(40)`), `status` (`varchar(24)`), `accepted_responses_count` (`int` default `0`), `issued_credentials_count` (`int` default `0`), `starts_at` (`timestamptz` nullable), `ends_at` (`timestamptz` nullable), `published_at` (`timestamptz` nullable), `closed_at` (`timestamptz` nullable), `version` (`int` default `1`), `timestamps`, `deleted_at` (`timestamptz` nullable) | `UNIQUE(slug)`, `INDEX(creator_id, status)`, `INDEX(status, starts_at, ends_at)`, `CHECK (accepted_responses_count >= 0)`, `CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)` |
| `assessment_configurations` | `id` (`uuid` PK), `assessment_id` (`uuid` unique FK → `assessments.id` cascade), `response_capacity` (`int` nullable), `participant_capacity` (`int` nullable), `max_attempts` (`int` default `1`), `timer_seconds` (`int` nullable), `allow_incomplete_submission` (`boolean` default `false`), `allow_email_receipt` (`boolean` default `true`), `e2ee_enabled` (`boolean` default `false`), `encryption_key_version` (`int` nullable), `encryption_public_key` (`text` nullable), `min_group_size` (`int` default `5`), `consent_notice` (`text`), `scoring_enabled` (`boolean` default `false`), `settings_json` (`jsonb` default `'{}'`) | `CHECK (response_capacity IS NULL OR response_capacity > 0)`, `CHECK (participant_capacity IS NULL OR participant_capacity > 0)`, `CHECK (min_group_size >= 1)` |

### Lifecycle & Privacy Invariants

1. **Public Key Snapshot on Publish:** When `e2ee_enabled = true`, publishing snapshots the creator's active `public_key_b64` and `key_version` onto `assessment_configurations` so later key rotations (`PLAN-B-02`) do not break an active assessment.
2. **Post-Publish Immutability Lock:** Once `status` leaves `draft` (or `accepted_responses_count > 0`), `participation_mode`, `execution_mode`, `e2ee_enabled`, and question structure cannot be mutated; creators must call `POST /duplicate`.

---

## 3. REST API Endpoint Inventory & Contracts

| Method | Path | Auth / Policy | Request Validation | Success / Error Matrix |
|---|---|---|---|---|
| `GET` | `/api/v1/assessments` | `auth:sanctum` | Query: `q`, `status`, `mode`, `sort`, `per_page` (`<=50`) | `200` paginated resource + KPI summary |
| `POST` | `/api/v1/assessments` | `auth:sanctum`, `verified` | `title`, `execution_mode`, `participation_mode`, optional `template_version_id` | `201` (clones pinned template version if provided) \| `422` |
| `GET` | `/api/v1/assessments/{id}` | `auth:sanctum`, Policy `view` | — | `200` assessment + config + sections/questions \| `403` \| `404` |
| `PATCH` | `/api/v1/assessments/{id}` | `auth:sanctum`, Policy `update` | `version` (optimistic lock int), editable fields per current `status` | `200` (increments `version`) \| `409` stale version / locked field \| `422` |
| `DELETE` | `/api/v1/assessments/{id}` | `auth:sanctum`, Policy `delete` | Optional `confirm_title` if `accepted_responses_count > 0` | `204` (soft delete) \| `403` \| `409` |
| `POST` | `/api/v1/assessments/{id}/publish` | `auth:sanctum`, Policy `publish` | Pre-publish readiness validation (`PLAN-B-04`) | `200` (`published` or `scheduled` if `starts_at > now()`) \| `409` \| `422` |
| `POST` | `/api/v1/assessments/{id}/close` | `auth:sanctum`, Policy `update` | — | `200` (`closed`, sets `closed_at`) \| `409` already closed |
| `POST` | `/api/v1/assessments/{id}/duplicate` | `auth:sanctum`, Policy `view` | — | `201` deep-clones draft with fresh unique slug |

---

## 4. Domain Services, State Machine & Scheduled Jobs

```text
  [draft] --(publish, starts_at <= now)--> [published] --(close / ends_at / capacity full)--> [closed] --(archive)--> [archived]
     \                                         ^
      \--(publish, starts_at > now)--> [scheduled] --(scheduler / lazy check at starts_at)--/
```

- **Slug Generator & Reserve List:** Generates readable URL slugs (`slugify(title) + '-' + random4` if taken), explicitly blocking reserved paths (`admin`, `api`, `auth`, `login`, `register`, `dashboard`, `participate`, `live`, `events`, `health`).
- **Scheduled Auto-Open & Auto-Close (`SyncAssessmentSchedulesJob`):** Runs every minute via Laravel Scheduler:
  - Transitions `scheduled` → `published` where `starts_at <= now()`.
  - Transitions `published` → `closed` where `ends_at IS NOT NULL AND ends_at <= now()`.
  - Note: Public endpoints (`PLAN-B-06`) also evaluate `starts_at` / `ends_at` dynamically in SQL so a 1-minute scheduler lag never accepts late submissions!

---

## 5. Defensive Programming, Security & Concurrency Specification

1. **Optimistic Concurrency Control (`409`):** `PATCH /assessments/{id}` performs `WHERE id = ? AND version = ?` (incrementing `version = version + 1`); `0` affected rows returns `409 Conflict` so two open builder tabs never silently overwrite each other.
2. **Capacity Floor Validation:** If creator lowers `response_capacity` while `published`, enforce `new_capacity >= accepted_responses_count` (`422` otherwise).
3. **No Existence Leak on `403`:** Policy checks return `403` consistently without revealing metadata of another creator's assessment.
4. **Template Pinning:** Creating from `template_version_id` copies the exact immutable snapshot into `assessment_sections` & `assessment_questions`, guaranteeing independence from future template edits (`PLAN-B-07`).

---

## 6. Target Laravel File & Module Map (`server/`)

```text
server/app/
├── Http/Controllers/Api/V1/AssessmentController.php
└── Modules/Assessments/
    ├── Console/SyncAssessmentSchedulesCommand.php
    ├── Models/
    │   ├── Assessment.php
    │   └── AssessmentConfiguration.php
    ├── Policies/AssessmentPolicy.php
    ├── Requests/
    │   ├── StoreAssessmentRequest.php
    │   ├── UpdateAssessmentRequest.php
    │   └── PublishAssessmentRequest.php
    ├── Resources/AssessmentResource.php
    └── Services/
        ├── AssessmentLifecycleService.php
        └── SlugReservationService.php
```

---

## 7. Verification & Automated Test Matrix

1. **State Transitions:** `draft` → `scheduled` (future `starts_at`) → `SyncAssessmentSchedulesCommand` → `published` → `close` → `closed`.
2. **Optimistic Lock Conflict:** Send two `PATCH` requests with `version = 1` → first succeeds (`version = 2`), second returns `409`.
3. **Post-Publish Immutability:** Attempt to `PATCH` `participation_mode` after publish → assert `409`; call `POST /duplicate` → assert clean new `draft`.
4. **Slug Reservation Guard:** Attempt to set slug `admin` or `participate` → assert `422`.
5. **E2EE Key Snapshot:** Publish E2EE assessment when creator has key `v1`, rotate creator key to `v2` → assert published assessment still retains `v1` public key snapshot.
