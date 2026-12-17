# PLAN-F-04 — Creator Dashboard, Assessment Hub & Distribution

**Status:** Dashboard (`/dashboard`) Scaffolded; Assessment Management, Control Center, Share/QR & Eligible Participants Planned  
**Target Phase:** Phase 1 (Core Hub & Links) → Phase 2 (Membership & Invitations)  
**Dependencies:** `PLAN-F-01`, `PLAN-F-03`, Laravel `/api/v1/assessments/*`  
**References:** [`PLAN-F-00.md`](PLAN-F-00.md) | [`PLAN-B-00.md`](../backend/PLAN-B-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§3.2, 8, 12 (FR-002, FR-05, FR-08, FR-09, FR-13), 18

---

## 1. Module Goal & Boundaries

Provide the Creator's operational hub after sign-in: workspace overview, searchable assessment directory, assessment lifecycle control center (open/close/schedule/capacity), shareable link & QR code distribution, and eligible participant / invitation management.

| In Scope | Out of Scope |
|---|---|
| Creator Dashboard (`/dashboard`) | Editing sections/questions (`PLAN-F-05.md`) |
| My Assessments directory (`/assessments`) | Participant questionnaire submission (`PLAN-F-06.md`) |
| Assessment Control Center (`/assessments/:id`) | Decrypted response analytics & exports (`PLAN-F-08.md`) |
| Share & QR Distribution (`/assessments/:id/share`) | Multi-session live event orchestration (`PLAN-F-09.md`) |
| Eligible Participants & Invitations (`/assessments/:id/participants`) | |

---

## 2. Screen Inventory

| Route | Screen / View | Access / Roles | Shell | Primary Purpose |
|---|---|---|---|---|
| `/dashboard` | Creator Dashboard | Authenticated Creator / Org Admin | `CreatorShell` | Overview KPIs, active/closing-soon assessments, quick actions, API health |
| `/assessments` | My Assessments Directory | Authenticated Creator / Org Admin | `CreatorShell` | Search, filter, sort, paginate, and act on assessments |
| `/assessments/:id` | Assessment Control Center | Owner / Authorized Editor | `CreatorShell` | Live capacity meter, availability window, manual Open/Close, quick links |
| `/assessments/:id/share` | Share & QR Distribution | Owner / Authorized Editor | `CreatorShell` | Copy public link, download SVG/PNG QR, configure access code |
| `/assessments/:id/participants` | Eligible Participants & Invitations | Owner / Authorized Editor | `CreatorShell` | Manage visible-membership roster (`Submitted`/`Pending`), bulk CSV import, one-time tokens |
| Modal | CSV Roster Import Dialog | Owner / Authorized Editor | Overlay Modal | Client-side parse, preview, deduplicate, and upload roster |

---

## 3. Screen-by-Screen Specifications

### 3.1 Creator Dashboard (`/dashboard`)

- **Anatomy:**
  - Welcome banner (`#FFF1F1` soft red, `#FAD1D1` border) with primary red pill `Create Assessment` (`/assessments/new`) and secondary yellow pill `Browse Templates` (`/templates`).
  - 4 KPI Cards (`Active Assessments`, `Published Templates`, `Accepted Responses`, `Closing Soon`).
  - Two balanced panels below: **Active & Closing Soon** (top 5 items with capacity bars) and **Quick Actions / System Health** (non-blocking Laravel `/api/v1/health` badge).
- **Empty State (New Creator):** Welcome checklist card (`1. Create your first assessment`, `2. Choose privacy mode`, `3. Share link or QR`) instead of empty tables.

### 3.2 My Assessments (`/assessments`)

- **URL-Synced Controls:** Search query (`?q=`), Status tabs (`All`, `Draft`, `Scheduled`, `Published`, `Closed`, `Archived`), Privacy Mode filter (`All`, `Identified`, `Anonymous + Visible`, `Fully Anonymous`), Sort (`Newest`, `Most Responses`, `Closing Soon`, `Title A–Z`), Page (`?page=`).
- **Row / Card Anatomy:** Title, `PrivacyModeBadge`, Status chip, `accepted_responses / response_capacity` progress indicator, schedule window, and row action menu (`Open Builder`, `Control Center`, `Share / QR`, `View Results`, `Duplicate`, `Close Now` / `Archive`, `Delete`).
- **Filtered Empty vs. Zero Empty:** Clearly distinguish "You haven't created any assessments yet" from "No assessments match your active filters" (with `Clear Filters` pill).

### 3.3 Assessment Control Center (`/assessments/:id`)

- **Purpose:** Operational view once an assessment is published or scheduled.
- **Widgets:**
  - Status & Privacy Mode header + warning if assessment is `Published` (structural edits locked).
  - **Capacity Monitor:** Side-by-side progress meters for **Response Capacity** (`accepted / max_responses`) and **Participant Eligibility Capacity** (`issued_credentials / max_participants`), distinguishing the two per `PROJECT-SPECS.md` §8.1–8.2.
  - **Manual Open / Close Toggle:** Requires `ConfirmActionDialog` before closing an active assessment early; rolls back toggle cleanly if API fails.
  - **Destructive Zone:** Archive or Delete (requires typing assessment title if `accepted_responses > 0`).

### 3.4 Share & QR Distribution (`/assessments/:id/share`)

- **State Gate:** If assessment status is `Draft`, display a clear yellow callout ("Publish your assessment to activate public participation links") with a direct `Go to Builder & Publish` CTA rather than showing a dead link.
- **Published View:**
  - `CopyableField` with full participant URL (`/a/:slug`), fallback manual select-all if Clipboard API is blocked.
  - Crisp client-rendered QR code (`qrcode.react` / `qrcode`) with **Download SVG** and **Download PNG** (with white quiet zone for reliable scanning on projector/print).

### 3.5 Eligible Participants & Invitations (`/assessments/:id/participants` — Phase 2)

- **Hard Architectural Privacy Rule:** For `anonymous_visible_membership` assessments, rows show **only** `{ Participant Identifier/Label, Status (Pending | Submitted | Revoked), Invited At, Redeemed At (rounded/bucketed if configured) }`. **There is NEVER a "View Response" button, response ID link, or sort-by-exact-submission-order leak in this UI.**
- **Capabilities:**
  - Add single eligible participant or generate anonymous one-time invitation codes (batch download as CSV).
  - **Bulk CSV Import Dialog:** Parses CSV locally first, previews valid vs. malformed/duplicate rows (max file size `2MB`, max `5,000` rows per batch), rejects invalid emails/identifiers before hitting API, and displays row-level server failures if any fail.
  - **Revoke / Re-issue Invitation:** Allowed only while `Pending` (or marks credential revoked with confirmation).

### 3.6 UI State & Error Matrix

| Condition / HTTP Code | Screen(s) | UI Behavior | Exact Recovery Action |
|---|---|---|---|
| Loading | `/dashboard`, `/assessments`, `/:id` | Skeleton cards/rows matching layout height | Wait or cancel |
| Empty (0 assessments) | `/assessments` | Warm empty card with `Create First Assessment` CTA | Click CTA |
| Filtered Empty | `/assessments`, `/participants` | "No matching records" + `Clear Filters` pill | Reset filters |
| `403` Unauthorized Owner | `/assessments/:id*` | `403 Access Denied` view (no record title leak) | Return to `/assessments` |
| `404` Assessment Not Found | `/assessments/:id*` | Friendly "Assessment not found or deleted" card | Return to `/assessments` |
| `409` State Conflict (e.g., already closed / capacity reached) | Control Center / Participants | Alert banner explaining state changed elsewhere + auto-refresh data | Click `Refresh Status` |
| `422` CSV / Form Error | CSV Import / Control Center | Per-row error table (downloadable error CSV) | Fix CSV rows and re-upload |
| Optimistic Action Fails (`5xx`/Offline) | Close/Archive/Revoke | Rollback UI state immediately + error toast with Retry | Click `Retry` |

---

## 4. Defensive Programming & Resilience Specification

1. **URL-Driven Filter State:** Persist search, filters, sort, and page in `useSearchParams()` so browser Back/Forward from Control Center returns to the exact filtered list; sanitize invalid `?page=-5` or unknown `?status=` values safely back to defaults.
2. **CSV Formula-Injection & Encoding Defense:** When exporting invitation code CSVs, prefix any cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote (`'`) to protect Excel/Sheets users from CSV formula injection.
3. **Destructive Guardrails:** Closing a live assessment or deleting one with responses triggers `ConfirmActionDialog` displaying the exact current `accepted_responses` count so creators cannot wipe data accidentally.
4. **Polling / Stale-Data Refresh:** Control Center supports manual `Refresh` with `lastUpdated` timestamp and optional `30s` background refresh while tab is visible (`document.visibilityState === 'visible'`), paused when offline.

---

## 5. Frontend ↔ Backend API Contract

| Endpoint | Method | Purpose | Error / Edge Handling |
|---|---|---|---|
| `/api/v1/assessments` | `GET` | Paginated list (`q`, `status`, `mode`, `sort`, `page`) | `401`, `422` invalid query fallback, `5xx` retry |
| `/api/v1/assessments/{id}` | `GET` / `DELETE` | Control center detail / soft or hard delete | `403`, `404`, `409` |
| `/api/v1/assessments/{id}/duplicate` | `POST` | Clone assessment into new `Draft` | Double-submit lock |
| `/api/v1/assessments/{id}/close` | `POST` | Close assessment manually | `409` already closed -> refresh |
| `/api/v1/assessments/{id}/memberships` | `GET` / `POST` | List/import visible-membership roster | `422` row validation summary |
| `/api/v1/assessments/{id}/invitations` | `GET` / `POST` / `DELETE` | Issue or revoke anonymous one-time credentials | `409` participant capacity exceeded |

---

## 6. Target Component & File Map (`client/src/`)

```text
client/src/
├── components/
│   ├── PrivacyModeBadge.jsx           # Color-coded chip (Identified / Visible-Anon / Full-Anon)
│   ├── AssessmentStatusChip.jsx       # Draft / Scheduled / Published / Closed / Archived pill
│   ├── CapacityMeter.jsx              # Rounded red/yellow progress bar with exact counts
│   ├── QrCodeCard.jsx                 # Client QR generator + PNG/SVG download
│   └── CsvRosterImportDialog.jsx    # Local CSV parser, preview, & error reporter
├── pages/
│   ├── DashboardPage.jsx              # Existing scaffold -> wire live KPIs & closing-soon list
│   ├── AssessmentsListPage.jsx        # Planned directory with URL-synced filters
│   ├── AssessmentDetailPage.jsx       # Planned Control Center
│   ├── AssessmentSharePage.jsx        # Planned Share & QR view
│   └── AssessmentParticipantsPage.jsx # Planned visible-membership & invitation console
└── services/
    └── assessmentService.js           # Planned assessment & membership API calls
```

---

## 7. E2E Verification & Acceptance Scenarios

1. **List Filtering & Back Navigation:** Filter `/assessments` by `Published` + search query → open Control Center → click browser Back → verify filters and page state remain intact.
2. **Capacity Meter Distinction:** Configure `participant_capacity = 50` and `response_capacity = 40` → verify both meters display independently and block issuing a 51st invitation.
3. **Privacy Leak Prevention (Visible Membership):** On `/assessments/:id/participants` for an `anonymous_visible_membership` assessment, verify `Submitted` rows display status without any link, ID, or timestamp precision that correlates to a response.
4. **CSV Import Defensive Handling:** Upload malformed/duplicate CSV → verify client catches invalid rows before API submit and displays downloadable row-error feedback.
5. **Draft Share Guard:** Visit `/assessments/:id/share` on a `Draft` assessment → verify warning notice and Publish link appear instead of an active public URL.
