# PLAN-B-07 — Templates & Immutable Version Snapshot Engine

**Status:** Planned  
**Target Phase:** Phase 3 (Reusable Templates & Immutable Versioning)  
**Dependencies:** `PLAN-B-01`, `PLAN-B-03`, `PLAN-B-04`, `PLAN-F-07.md`  
**References:** [`PLAN-B-00.md`](PLAN-B-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§5.1–5.2, 12 (FR-016, FR-017), 16, 17

---

## 1. Module Goal & Boundaries

Manage reusable assessment templates and guarantee **strict version immutability** (`v1.0`, `v1.1`, ...): once a `template_version` is published, it is locked permanently as a read-only `jsonb` snapshot so historical assessments referencing `v1.0` are never silently altered when `v1.1` is released.

| In Scope | Out of Scope |
|---|---|
| `templates` & `template_versions` tables | Reusable `question_bank` CRUD (`PLAN-B-04`) |
| `/api/v1/templates/*`, `/versions`, `/duplicate`, JSON import/export | Organization role management (`PLAN-B-10`) |
| Immutable snapshot cloning into new assessments (`PLAN-B-03`) | Evaluation framework licensing mappings (`PLAN-B-10`) |

---

## 2. Neon PostgreSQL Data Model & Constraints

| Table | Key Columns (PostgreSQL Types) | Constraints & Indexes |
|---|---|---|
| `templates` | `id` (`uuid` PK), `creator_id` (`uuid` FK → `users.id`), `organization_id` (`uuid` nullable), `scope` (`varchar(24)` `'personal' \| 'organization' \| 'global'`), `title` (`varchar(200)`), `description` (`text` nullable), `category` (`varchar(80)` nullable), `latest_version_id` (`uuid` nullable), `archived_at` (`timestamptz` nullable), `timestamps` | `INDEX(creator_id, scope, archived_at)` |
| `template_versions` | `id` (`uuid` PK), `template_id` (`uuid` FK → `templates.id` cascade), `version_label` (`varchar(32)` e.g. `'1.0'`, `'1.1'`), `version_number` (`int`), `status` (`varchar(24)` `'draft' \| 'published'`), `change_summary` (`text` nullable), `snapshot_json` (`jsonb`), `published_at` (`timestamptz` nullable), `created_by` (`uuid` FK → `users.id`), `created_at` | `UNIQUE(template_id, version_label)`, `UNIQUE(template_id, version_number)`, `INDEX(template_id, status)` |

### Immutability Invariant

- Rows in `template_versions` with `status === 'published'` MUST NEVER accept `UPDATE` on `snapshot_json`, `version_label`, or `version_number` (enforced both in `TemplatePolicy` / `TemplateVersionService` and via a PostgreSQL `BEFORE UPDATE OR DELETE` trigger or Eloquent `updating` guard throwing `ImmutableTemplateVersionException` → `409`).

---

## 3. REST API Endpoint Inventory & Contracts

| Method | Path | Auth / Policy | Request Validation | Success / Error Matrix |
|---|---|---|---|---|
| `GET` | `/api/v1/templates` | `auth:sanctum` | Query: `scope`, `q`, `category`, `archived` | `200` paginated templates + `latest_version` metadata |
| `POST` | `/api/v1/templates` | `auth:sanctum` | Create blank or import validated JSON (`schema_version`, `sections`, `questions <= 200`) | `201` \| `422` invalid JSON schema |
| `GET` | `/api/v1/templates/{id}` | `auth:sanctum`, Policy `view` | — | `200` template + ordered versions + assessment usage counts \| `403` \| `404` |
| `PATCH` | `/api/v1/templates/{id}` | `auth:sanctum`, Policy `update` | Metadata (`title`, `category`, `archived_at`, `scope` org share) | `200` \| `403` \| `422` |
| `POST` | `/api/v1/templates/{id}/versions` | `auth:sanctum`, Policy `update` | `{ version_bump: 'minor' \| 'major', change_summary, snapshot_json }` | `201` creates immutable published version (`v1.1` / `v2.0`) \| `409` duplicate version |
| `POST` | `/api/v1/templates/{id}/duplicate` | `auth:sanctum`, Policy `view` | Optional `version_id` | `201` clones into new `personal` template at `v1.0` draft |

---

## 4. Domain Services & Workflows

1. **Snapshot Validation (`TemplateSnapshotValidator`):** Validates every section and question inside `snapshot_json` through `QuestionTypeRegistry` and `ConditionalVisibilityValidator` (`PLAN-B-04`) before saving or publishing a version.
2. **Import Sanitization (`TemplateImportService`):** Parses uploaded JSON payloads defensively—checks `schema_version` compatibility, strips dangerous HTML/script payloads from titles/descriptions, rejects unknown keys or deep nesting (`max depth 10`), and limits question count (`<= 200`).
3. **Instantiation into Assessment (`PLAN-B-03`):** When creating an assessment from `template_version_id`, copies `snapshot_json` into `assessment_sections` and `assessment_questions` while recording `assessments.template_version_id` for lineage and historical comparison (`PLAN-B-08`).

---

## 5. Defensive Programming, Security & Concurrency Specification

1. **Database-Backed Version Sequence:** Lock parent `templates` row (`lockForUpdate()`) during `POST /versions` when computing `MAX(version_number) + 1` so concurrent publish clicks cannot collide on `UNIQUE(template_id, version_number)`.
2. **Read-Only Global Templates:** `scope = 'global'` templates are readable by all creators but mutable only by `platform_admin` (`PLAN-B-10`).
3. **Safe Archive vs. Delete:** Templates referenced by any `assessments.template_version_id` reject hard deletion (`409`) and instead support `archived_at` soft hiding.

---

## 6. Target Laravel File & Module Map (`server/`)

```text
server/app/
├── Http/Controllers/Api/V1/TemplateController.php
└── Modules/Templates/
    ├── Exceptions/ImmutableTemplateVersionException.php
    ├── Models/
    │   ├── Template.php
    │   └── TemplateVersion.php
    ├── Policies/TemplatePolicy.php
    ├── Requests/
    │   ├── StoreTemplateRequest.php
    │   └── PublishTemplateVersionRequest.php
    └── Services/
        ├── TemplateVersionService.php
        └── TemplateImportService.php
```

---

## 7. Verification & Automated Test Matrix

1. **Immutable Version Pinning:** Publish `v1.0` → create Assessment A → publish `v1.1` → assert Assessment A still references `v1.0` and retains `v1.0` questions; attempt direct `PUT`/model update on `v1.0` → assert `409` / exception.
2. **Concurrent Version Publish:** Simulate two `POST /versions` requests → verify unique version numbering without race error or silent overwrite.
3. **Malformed / Unsupported Import:** Import JSON with unknown `question_type` or `>200` questions → assert `422` schema rejection.
