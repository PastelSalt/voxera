# PLAN-F-08 — Results, Client-Side Decryption, Analytics & Reporting

**Status:** Planned  
**Target Phase:** Phase 2 (Client-Side E2EE Decryption) → Phase 3 (Analytics, Historical Comparisons & Exports)  
**Dependencies:** `PLAN-F-01`, `PLAN-F-04`, `PLAN-F-06` (`clientCrypto.js`), Recharts, Laravel `/api/v1/assessments/{id}/analytics|reports|exports`  
**References:** [`PLAN-F-00.md`](PLAN-F-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§10.2, 10.5, 11, 12 (FR-019, FR-020, FR-023), 18

---

## 1. Module Goal & Boundaries

Deliver authorized assessment analytics, **client-side decryption** for End-to-End Encrypted responses, **small-group privacy suppression**, historical template comparisons, and PDF/CSV/XLSX export workflows.

| In Scope | Out of Scope |
|---|---|
| Assessment Results Dashboard (`/assessments/:id/results`) | Real-time live projector display (`PLAN-F-09.md`) |
| Client-Side E2EE Key Unlock & Batch Decryption Gate (Phase 2) | Creator key generation & rotation settings (`PLAN-F-03.md`, `PLAN-F-10.md`) |
| Small-Group Privacy Suppression UI | Server-side export file generation (`PLAN-B-04`) |
| Historical Comparison View (`/assessments/:id/compare`) | |
| Reports & Exports Center (`/reports`, `/assessments/:id/exports`) | |

---

## 2. Screen Inventory

| Route | Screen / View | Access / Roles | Shell | Primary Purpose |
|---|---|---|---|---|
| `/assessments/:id/results` | Results & Analytics Dashboard | Owner / Authorized Viewer | `CreatorShell` | KPI summary, section averages, Recharts distributions, open-text viewer |
| Gate inside `/results` | E2EE Key Unlock Overlay (Phase 2) | Authorized Key Holder | In-Page Card / Modal | Unlock private key in memory (passphrase or recovery file) & decrypt batch |
| State inside `/results` | Small-Group Suppression View | Owner / Viewer | In-Page Protected Panel | Withhold individual/granular breakdown when anonymous `N < min_group_size` |
| `/assessments/:id/compare` | Historical Comparison View | Owner / Authorized Viewer | `CreatorShell` | Compare scores/distributions across assessments sharing a template |
| `/assessments/:id/exports`, `/reports` | Reports & Exports Center | Owner / Authorized Viewer | `CreatorShell` | Configure PDF/CSV/XLSX/Research exports and track async download jobs |

---

## 3. Screen-by-Screen Specifications

### 3.1 Results & Analytics Dashboard (`/assessments/:id/results`)

- **Top KPI Strip:** Total Accepted Responses, Participation Rate (`submitted / eligible` when visible membership is enabled), Completion Rate, Weighted Score Average (if scoring enabled).
- **Visualizations (Recharts):**
  - Choice / Scale questions: Horizontal bar charts + rating distribution histograms styled in Crimson Red (`#D32F2F`) and Golden Yellow (`#F5B700`) with accessible tooltips & data table toggle (`View as Table` for screen readers).
  - Section-level summary cards showing section average & weight contribution.
  - Open-ended (`Short Answer` / `Long Answer`) paginated response list (never dumping 5,000 rows into DOM at once).
- **Four Distinct Non-Chart States (Never Confused):**
  1. **Zero Responses (`0`):** Empty card ("No responses submitted yet — share your link to begin collecting feedback").
  2. **Small-Group Privacy Suppressed (`0 < N < min_group_size`, e.g., `< 5` in anonymous modes):** Explicit yellow/red privacy shield card: *"Detailed breakdowns are hidden because fewer than 5 anonymous responses have been received, protecting individual respondents from identification."*
  3. **E2EE Locked:** Key Unlock Gate prompting creator to unlock their private key locally.
  4. **Load Error:** Retry card without clearing already-decrypted in-memory cache.

### 3.2 Client-Side E2EE Key Unlock & Batch Decryption (Phase 2)

- **Flow (`PROJECT-SPECS.md` §10.2 & §10.5):**
  1. Fetch paginated encrypted response records (`ciphertext`, `iv`, `auth_tag`, `ephemeral_public_key`, `key_version`).
  2. Creator enters passphrase (or selects `.voxkey` recovery file) to unwrap their private key **in browser RAM only**.
  3. Decrypt records incrementally in chunks (or Web Worker) with a live progress bar (`Decrypting 120 / 340 responses...`) + `Cancel` button.
  4. Aggregate statistics locally in browser memory to feed Recharts.
- **Corrupt Record Handling:** If 2 out of 100 ciphertexts fail authentication tag verification, do **not** crash the entire dashboard—display `98 decrypted · 2 failed integrity verification` warning badge and inspectable error summary.

### 3.3 Historical Comparison View (`/assessments/:id/compare`)

- Allows selecting up to 4 historical assessments derived from the same `template_id` (even across `v1.0` / `v1.1` for matching question keys) and renders side-by-side trend lines/bars. Respects small-group suppression per compared assessment independently.

### 3.4 Reports & Exports Center (`/reports` & `/assessments/:id/exports`)

- **Formats (`PROJECT-SPECS.md` §11.2):** `PDF` (formatted summary report), `CSV` (raw/summary tabular), `XLSX` (workbook), and `Research Dictionary + Codebook` (Phase 5).
- **Privacy Guard on Export:** If an assessment is small-group suppressed, individual-row CSV/XLSX export is disabled/blocked with clear explanation; for E2EE assessments, CSV/PDF is generated **client-side** from decrypted in-memory records so plaintext never touches the server!
- **Async Server Export Job Tracker (Non-E2EE):** Tracks `Queued` → `Processing` → `Ready (Expires in 15m)` → `Failed (Retry)` via capped polling (`max 20 polls`, then manual `Check Status`).

### 3.5 UI State & Error Matrix

| Condition / Error | UI Behavior | Exact Recovery Action |
|---|---|---|
| Wrong Key Passphrase | Inline red error ("Passphrase did not unlock your private key") | Re-enter passphrase or import recovery key file |
| Partial Decryption Failure | Render valid aggregate charts + warning banner listing failed record count | Export diagnostic log / contact support |
| Small-Group Threshold Active | Suppress granular charts & row exports; show aggregate total count only (if allowed) | Wait until `N >= min_group_size` |
| Export Job Timeout / `5xx` | Job card switches to `Failed` without losing export config | Click `Retry Export` |
| Download Link Expired (`410`) | Show "Download link expired" on job row | Click `Regenerate Export` |
| Idle / Logout While Decrypted | Auto-purge decrypted plaintext & unwrapped key from React state/memory after idle timeout or logout | Re-unlock key to view again |

---

## 4. Defensive Programming & Resilience Specification

1. **In-Memory-Only Decrypted Data:** Never write unwrapped private keys or decrypted plaintext responses to `localStorage`, `sessionStorage`, or IndexedDB. Wipe all decrypted state on route unmount (or configurable idle timeout) and immediately on `LOGOUT`.
2. **CSV Formula-Injection Sanitization:** Before client-side CSV/XLSX generation, neutralize cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` by prefixing `'`.
3. **Large Dataset Protection:** Paginate/virtualize open-text response lists (`25` items/page) and run batch Web Crypto decryption in `25`-record micro-batches (yielding to the main thread / Web Worker) so the browser tab never freezes on `1,000+` responses.
4. **Accessible Charts:** Every Recharts visualization includes a `View Data Table` toggle and descriptive `aria-label` so insights are accessible without relying solely on SVG hover tooltips.

---

## 5. Frontend ↔ Backend API Contract

| Endpoint | Method | Purpose | Error / Edge Handling |
|---|---|---|---|
| `/api/v1/assessments/{id}/analytics` | `GET` | Server aggregates (non-E2EE) or encrypted response bundle metadata | `403`, `404`, `423` small-group suppressed flag |
| `/api/v1/assessments/{id}/responses` | `GET` | Paginated encrypted ciphertext envelopes for client decryption (Phase 2) | `403`, `429` |
| `/api/v1/assessments/{id}/compare` | `GET` | Historical comparison metrics across linked template assessments | Handles partial permissions (`403` on unshared runs) |
| `/api/v1/assessments/{id}/reports` | `GET` | List generated report metadata & statuses | `5xx` retry |
| `/api/v1/assessments/{id}/exports` | `POST` | Request PDF/CSV/XLSX export job (non-E2EE) | `422` small-group block, `429` |

---

## 6. Target Component & File Map (`client/src/`)

```text
client/src/
├── components/analytics/
│   ├── KeyUnlockPanel.jsx             # Passphrase / keyfile unlock + memory-only wipe timer
│   ├── SmallGroupGuardCard.jsx        # Privacy suppression notice
│   ├── QuestionChartCard.jsx          # Recharts bar/pie/histogram + accessible table toggle
│   ├── OpenTextResponseList.jsx       # Paginated free-text viewer
│   └── ExportJobRow.jsx               # Queued/Ready/Expired/Retry export tracker
├── pages/
│   ├── AssessmentResultsPage.jsx      # /assessments/:id/results
│   ├── AssessmentComparePage.jsx      # /assessments/:id/compare
│   └── ReportsExportsPage.jsx         # /reports & /assessments/:id/exports
└── utils/
    ├── clientAnalytics.js             # Local aggregation over decrypted responses
    └── exportSanitizer.js             # Client CSV/PDF builder + formula-injection neutralization
```

---

## 7. E2E Verification & Acceptance Scenarios

1. **Small-Group Suppression:** View `/assessments/:id/results` with `3` anonymous responses (`min_group_size = 5`) → verify granular charts & row exports are suppressed cleanly; add 2 more responses → verify charts unlock.
2. **E2EE Wrong Passphrase vs. Success:** Enter wrong passphrase → verify inline error with zero partial leak; enter correct passphrase → verify chunked decryption completes and charts render.
3. **Corrupt Ciphertext Tolerance:** Inject 1 tampered ciphertext among 10 records → verify 9 records render and integrity warning accurately reports `1 failed`.
4. **Memory Wipe on Logout:** Unlock E2EE results → trigger logout in second tab or header → verify decrypted answers and keys are purged immediately from memory.
5. **CSV Formula-Injection Check:** Export free-text answer `=CMD|'/C calc'!A0` → verify exported CSV neutralizes leading `=` safely.
