# PLAN-B-08 — Scoring Engine, Analytics, Small-Group Privacy Suppression & Async Report Exports

**Status:** Planned  
**Target Phase:** Phase 2 (Encrypted Response Retrieval) → Phase 3 (Weighted Scoring, Small-Group Suppression & Exports)  
**Dependencies:** `PLAN-B-01`, `PLAN-B-03`, `PLAN-B-04`, `PLAN-B-06`, `PLAN-B-07`, `PLAN-F-08.md`  
**References:** [`PLAN-B-00.md`](PLAN-B-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§10.5, 11, 12 (FR-019, FR-020, FR-023), 16, 17

---

## 1. Module Goal & Boundaries

Compute weighted scores and aggregate statistics for non-E2EE assessments, serve paginated ciphertext bundles for authorized client-side E2EE decryption, **enforce small-group privacy suppression server-side**, support historical comparisons across template runs, and generate queued PDF/CSV/XLSX/Research exports safely.

| In Scope | Out of Scope |
|---|---|
| `evaluation_results`, `reports` tables | Client-side Web Crypto decryption (`PLAN-F-08.md`) |
| `/api/v1/assessments/{id}/analytics`, `/responses`, `/compare`, `/reports`, `/exports` | Live projector WebSocket stream (`PLAN-B-09`) |
| Weighted scoring service & small-group suppression guard (`min_group_size`) | |
| Queued export jobs (PDF, CSV, XLSX, codebook) + formula-injection neutralization | |

---

## 2. Neon PostgreSQL Data Model & Constraints

| Table | Key Columns (PostgreSQL Types) | Constraints & Indexes |
|---|---|---|
| `evaluation_results` | `id` (`uuid` PK), `assessment_id` (`uuid` unique FK → `assessments.id` cascade), `total_responses` (`int`), `completion_rate` (`numeric(5,2)`), `weighted_score_avg` (`numeric(8,2)` nullable), `aggregates_json` (`jsonb`), `computed_at` (`timestamptz`) | Used only for non-E2EE assessments when `total_responses >= min_group_size` |
| `reports` | `id` (`uuid` PK), `assessment_id` (`uuid` FK → `assessments.id` cascade), `requested_by` (`uuid` FK → `users.id`), `format` (`varchar(16)` `'pdf' \| 'csv' \| 'xlsx' \| 'json_codebook'`), `status` (`varchar(24)` `'queued' \| 'processing' \| 'ready' \| 'failed'`), `storage_key` (`varchar(255)` nullable), `expires_at` (`timestamptz` nullable), `error_summary` (`varchar(255)` nullable), `timestamps` | `INDEX(assessment_id, status)`, `INDEX(expires_at)` |

---

## 3. REST API Endpoint Inventory & Contracts

| Method | Path | Auth / Policy | Request Validation | Success / Error Matrix |
|---|---|---|---|---|
| `GET` | `/api/v1/assessments/{id}/analytics` | `auth:sanctum`, Policy `viewResults` | — | `200` summary + question distributions (or `suppressed: true` if `< min_group_size`, or `e2ee_locked: true` metadata) \| `403` \| `404` |
| `GET` | `/api/v1/assessments/{id}/responses` | `auth:sanctum`, Policy `viewResults` | Query: `page`, `per_page` (`<=100`), `section` | `200` paginated ciphertext envelopes (E2EE) or open-text items (non-E2EE) \| `423` small-group suppressed |
| `GET` | `/api/v1/assessments/{id}/compare` | `auth:sanctum`, Policy `viewResults` | Query: `compare_ids[]` (max `4` assessments sharing `template_id`) | `200` comparative summary (suppresses any compared run below its `min_group_size`) \| `403` \| `422` |
| `GET` | `/api/v1/assessments/{id}/reports` | `auth:sanctum`, Policy `viewResults` | — | `200` recent export jobs + temporary download links |
| `POST` | `/api/v1/assessments/{id}/exports` | `auth:sanctum`, Policy `viewResults`, `throttle:exports` | `{ format: 'pdf' \| 'csv' \| 'xlsx' \| 'json_codebook' }` | `202 { report_id, status: 'queued' }` \| `422` E2EE server export disallowed \| `423` small-group suppressed \| `429` |
| `GET` | `/api/v1/reports/{reportId}/download` | `auth:sanctum` or signed URL | Valid unexpired `expires_at` | `200` file stream (`Content-Disposition: attachment`) \| `410` expired |

---

## 4. Domain Services & Small-Group Privacy Logic

1. **Authoritative Small-Group Privacy Guard (`SmallGroupPrivacyGuard`):**
   - If `participation_mode !== 'identified'` AND `accepted_responses_count > 0` AND `accepted_responses_count < config.min_group_size` (default `5`):
     - `GET /analytics` returns `{ suppressed: true, min_group_size, accepted_responses_count, distributions: null }` (never leaking per-question answers).
     - `GET /responses` and `POST /exports` return `423 Locked` (`code: "privacy_suppressed"`).
     - *(Note: Even for E2EE assessments, holding back raw ciphertext fetches when `0 < N < min_group_size` prevents a creator from decrypting a single early respondent's anonymous answers!)*
2. **Weighted Scoring Engine (`WeightedScoringService`):** Computes normalized question scores multiplied by `assessment_questions.weight` and rolls up into section averages and overall score (`0–100%` or raw points) for non-E2EE assessments.
3. **Async Export Pipeline (`GenerateAssessmentReportJob`):** Runs on `exports` queue, enforces small-group guard inside the job as well (TOCTOU protection), generates sanitized PDF/CSV/XLSX in private storage, sets `expires_at = now()->addMinutes(15)`, and relies on a scheduled cleanup command to delete expired report files.

---

## 5. Defensive Programming, Security & Concurrency Specification

1. **CSV / XLSX Formula-Injection Neutralization (`ExportCellSanitizer`):** Prefix any string cell beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` before writing CSV or XLSX cells.
2. **E2EE Server Blindness:** `POST /exports` rejects (`422`) server-side `CSV`/`XLSX`/`PDF` generation for `e2ee_enabled = true` assessments because the server has no plaintext; E2EE exports are generated client-side (`PLAN-F-08.md`).
3. **Query Pagination & Memory Safety:** Never `->get()` unbounded `encrypted_responses` into PHP memory when generating non-E2EE exports; stream with `cursor()` / `chunkById(200)`.
4. **Cross-Assessment Comparison Authorization:** `GET /compare` verifies Policy `viewResults` on **every** requested `compare_ids[]` individually—never leaking another creator's assessment even if it shares a global `template_id`.

---

## 6. Target Laravel File & Module Map (`server/`)

```text
server/app/
├── Http/Controllers/Api/V1/
│   ├── AnalyticsController.php
│   └── ReportExportController.php
└── Modules/Analytics/
    ├── Console/PruneExpiredReportsCommand.php
    ├── Jobs/GenerateAssessmentReportJob.php
    ├── Models/
    │   ├── EvaluationResult.php
    │   └── Report.php
    ├── Requests/CreateExportRequest.php
    └── Services/
        ├── SmallGroupPrivacyGuard.php
        ├── WeightedScoringService.php
        ├── AnalyticsAggregationService.php
        └── ExportCellSanitizer.php
```

---

## 7. Verification & Automated Test Matrix

1. **Small-Group Suppression Enforcement:** Anonymous assessment (`min_group_size = 5`) with 3 responses → `/analytics` omits breakdowns (`suppressed: true`), `/responses` returns `423`, `/exports` returns `423`; after 2 more responses (`5` total), analytics unlock.
2. **Early-Decrypt Bypass Blocked (E2EE):** E2EE anonymous assessment with 2 responses → `GET /responses` returns `423` until `5` responses accumulate.
3. **CSV Formula Injection Neutralization:** Submit `=1+1` and `@SUM(A1)` in non-E2EE short answer → verify exported CSV escapes them as `'=1+1` and `'@SUM(A1)`.
4. **Cross-Assessment Compare Auth:** Request `compare_ids` containing another user's assessment ID → assert `403`.
5. **Expired Export Cleanup:** Set `expires_at` in past → download returns `410`; scheduled cleanup removes file from storage.
