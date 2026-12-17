# PLAN-B-10 — Organizations, Configurable Evaluation Frameworks, Platform Admin & Audit Logging

**Status:** Planned  
**Target Phase:** Phase 5 (Institutional Organizations, Evaluation Frameworks & Platform Governance)  
**Dependencies:** `PLAN-B-01`, `PLAN-B-02`, `PLAN-B-03`, `PLAN-B-07`, `PLAN-F-10.md`  
**References:** [`PLAN-B-00.md`](PLAN-B-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§2.1, 2.3, 5.3, 12 (FR-024, FR-025), 16, 17

---

## 1. Module Goal & Boundaries

Deliver institutional **Organization** workspaces and RBAC, configurable **Evaluation Framework** question mappings (with strict non-certification/copyright compliance), **Platform Administrator** governance endpoints (health, retention, account management, abuse moderation), and append-only privacy-conscious **Audit Logs**—all while strictly preserving response confidentiality against unauthorized admins.

| In Scope | Out of Scope |
|---|---|
| `organizations`, `organization_members`, `frameworks`, `framework_mappings`, `abuse_reports`, `audit_logs` | Creator personal assessments (`PLAN-B-03`) |
| `/api/v1/organizations/*`, `/api/v1/frameworks/*`, `/api/v1/admin/*` | Participant response submission (`PLAN-B-06`) |
| Append-only administrative `AuditLogService` & retention pruning job | |

---

## 2. Neon PostgreSQL Data Model & Constraints

| Table | Key Columns (PostgreSQL Types) | Constraints & Indexes |
|---|---|---|
| `organizations` | `id` (`uuid` PK), `name` (`varchar(160)`), `slug` (`varchar(100)`), `retention_days` (`int` default `365`), `settings_json` (`jsonb` default `'{}'`), `timestamps` | `UNIQUE(slug)` |
| `organization_members` | `id` (`uuid` PK), `organization_id` (`uuid` FK → `organizations.id` cascade), `user_id` (`uuid` FK → `users.id` cascade), `org_role` (`varchar(24)` `'org_admin' \| 'creator' \| 'viewer'`), `status` (`varchar(24)` `'invited' \| 'active' \| 'revoked'`), `joined_at` (`timestamptz` nullable), `timestamps` | `UNIQUE(organization_id, user_id)`, `INDEX(organization_id, org_role, status)` |
| `frameworks` | `id` (`uuid` PK), `organization_id` (`uuid` nullable), `code` (`varchar(64)`), `name` (`varchar(160)`), `version` (`varchar(32)`), `is_global` (`boolean` default `false`), `disclaimer_notice` (`text`), `criteria_json` (`jsonb`), `timestamps` | `UNIQUE(organization_id, code, version)` |
| `framework_mappings` | `id` (`uuid` PK), `framework_id` (`uuid` FK → `frameworks.id` cascade), `template_version_id` (`uuid` nullable), `question_key` (`varchar(64)`), `criterion_code` (`varchar(64)`), `evidence_required` (`boolean` default `false`), `scoring_rule_json` (`jsonb` default `'{}'`), `timestamps` | `INDEX(framework_id, criterion_code)` |
| `abuse_reports` | `id` (`uuid` PK), `assessment_id` (`uuid` FK → `assessments.id` cascade), `category` (`varchar(40)`), `details` (`text`), `status` (`varchar(24)` `'open' \| 'dismissed' \| 'action_taken'`), `reviewed_by` (`uuid` nullable FK → `users.id`), `resolution_note` (`text` nullable), `reviewed_at` (`timestamptz` nullable), `timestamps` | `INDEX(status, created_at)` — never exposes encrypted responses |
| `audit_logs` | `id` (`uuid` PK), `actor_user_id` (`uuid` nullable FK → `users.id` nullOnDelete), `actor_role` (`varchar(32)`), `action` (`varchar(80)`), `target_type` (`varchar(64)`), `target_id` (`uuid` nullable), `metadata_json` (`jsonb` default `'{}'`), `created_at` (`timestamptz`) | **Append-only**; `INDEX(action, created_at)`, `INDEX(target_type, target_id)` |

### Confidentiality & Compliance Invariants

1. **Admin Confidentiality Boundary (`PROJECT-SPECS.md` §§2.1 & 2.3):** Neither `org_admin` nor `platform_admin` roles automatically pass `AssessmentPolicy::viewResults()` for confidential/encrypted assessments unless explicitly authorized, and `admin/*` endpoints **never** query or return `encrypted_responses.payload_json`.
2. **Privacy-Safe Audit Logs:** `audit_logs` records administrative/creator/security events (login, role change, publish, close, key rotation, abuse action, retention update)—**never** anonymous participant submissions, invitation redemptions, or participant IPs.
3. **Framework Copyright Guard:** `frameworks` stores configurable user/org criteria codes and custom titles only; platform seeders/docs must never redistribute copyrighted ISO/standard text.

---

## 3. REST API Endpoint Inventory & Contracts

| Method | Path | Middleware / Policy | Request Validation | Success / Error Matrix |
|---|---|---|---|---|
| `GET` / `POST` / `PATCH` | `/api/v1/organizations/{id}/members` | `auth:sanctum`, `OrgPolicy` | `email`, `org_role` (`org_admin \| creator \| viewer`) | `200`/`201` \| `403` \| `409` last `org_admin` removal \| `422` |
| `GET` / `POST` / `PATCH` | `/api/v1/frameworks` | `auth:sanctum` | `name`, `code`, `criteria_json`, `mappings[]` | `200`/`201` \| `403` \| `422` |
| `GET` | `/api/v1/admin/overview` | `auth:sanctum`, `role:platform_admin` | — | `200` aggregate counts, queue depth, retention policy \| `403` |
| `GET` / `PATCH` | `/api/v1/admin/users` | `auth:sanctum`, `role:platform_admin` | `status` (`active \| suspended`), required `reason` (`min:10`) | `200` (revokes Sanctum tokens on suspend) \| `403` \| `409` self-suspend blocked |
| `GET` / `POST` | `/api/v1/admin/abuse` | `auth:sanctum`, `role:platform_admin` | `action` (`dismiss \| close_assessment \| suspend_creator`), `resolution_note` (`min:10`) | `200` \| `403` \| `422` |
| `GET` | `/api/v1/admin/audit-logs` | `auth:sanctum`, `role:platform_admin` | Filter: `action`, `actor_user_id`, `from`, `to`, `page` | `200` paginated read-only logs \| `403` |

---

## 4. Defensive Programming, Security & Concurrency Specification

1. **Atomic Last-`org_admin` Lockout Prevention:** Demoting or deleting an `org_admin` locks `organization_members WHERE organization_id = ? AND org_role = 'org_admin' AND status = 'active'` via `lockForUpdate()`, counting active admins and rejecting (`409`) if `count <= 1`.
2. **Self-Lockout Guard for Platform Admins:** `PATCH /admin/users/{id}` forbids a `platform_admin` from suspending or demoting their own account (`409`).
3. **Append-Only Audit Enforcement:** `AuditLog` model blocks `update()` / `delete()` mutations in application hooks and records `actor_user_id`, `action`, and `target_id` inside the same DB transaction for critical admin/org transitions.
4. **Retention Policy Enforcement (`ApplyRetentionPoliciesJob`):** Scheduled daily job purges/archives expired expired receipts, old closed assessment responses past `retention_days` (where configured), and stale audit metadata cleanly in batched chunks (`500` rows/chunk).

---

## 5. Target Laravel File & Module Map (`server/`)

```text
server/app/
├── Http/
│   ├── Controllers/Api/V1/
│   │   ├── OrganizationController.php
│   │   ├── FrameworkController.php
│   │   └── AdminGovernanceController.php
│   └── Middleware/EnsurePlatformAdmin.php
└── Modules/Governance/
    ├── Console/ApplyRetentionPoliciesCommand.php
    ├── Models/
    │   ├── Organization.php
    │   ├── OrganizationMember.php
    │   ├── Framework.php
    │   ├── FrameworkMapping.php
    │   ├── AbuseReport.php
    │   └── AuditLog.php
    ├── Policies/
    │   ├── OrganizationPolicy.php
    │   └── FrameworkPolicy.php
    └── Services/
        ├── OrganizationRosterService.php
        ├── AbuseModerationService.php
        └── AuditLogService.php
```

---

## 6. Verification & Automated Test Matrix

1. **Strict Admin Boundary:** `platform_admin` and `org_admin` calling `GET /api/v1/assessments/{id}/responses` on an unshared/encrypted creator assessment → assert `403`.
2. **Last `org_admin` Guard:** Organization with 1 active `org_admin` → attempt to demote or remove → assert `409` and membership unchanged.
3. **Abuse Triage & Audit Trail:** `platform_admin` closes reported assessment with reason note → assert assessment transitions to `closed`, Sanctum/public access halts, and immutable `audit_logs` row is created.
4. **Non-Admin Access Rejection:** Standard `creator` calling `/api/v1/admin/overview` or `/admin/audit-logs` → assert `403`.
5. **Audit Log Immutability:** Attempt `AuditLog::first()->update(...)` or `delete()` → assert exception thrown.
