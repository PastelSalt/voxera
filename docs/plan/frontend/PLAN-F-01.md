# PLAN-F-01 — Shared Foundation, Shells, Navigation & Global Defensive UI

**Status:** Partially Scaffolded (`theme.js`, `BrandLogo`, `PublicNavbar`, `CreatorShell`, `NotFoundPage`, `api.js` exist; defensive wrappers & error boundaries planned)  
**Target Phase:** Phase 0 → Phase 1 (Core Infrastructure)  
**Dependencies:** `client/src/theme.js`, React Router DOM v6, Material UI v6, Laravel `/api/v1/health`  
**References:** [`PLAN-F-00.md`](PLAN-F-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§13, 18

---

## 1. Module Goal & Boundaries

Provide the shared visual shell, routing wrappers, API client transport, and global defensive UI primitives so every downstream Voxera module behaves predictably under network failures, expired sessions, React render crashes, offline events, and invalid URLs.

| In Scope | Out of Scope |
|---|---|
| MUI red–yellow–white rounded theme tokens & typography | Feature-specific business forms (Auth, Builder, Results) |
| 4 application layout shells (`PublicLayout`, `CreatorShell`, `MinimalParticipantShell`, `PresentationShell`) | Backend CORS/API implementation (see `PLAN-B-00.md`) |
| Global fallback screens (Error Boundary, `404`, `403`, `503`, Session Expired modal, Offline banner) | Specific participant questionnaire logic (`PLAN-F-06.md`) |
| Shared defensive primitives (`PageStateWrapper`, `ConfirmActionDialog`, `UnsavedChangesGuard`, `ToastProvider`, `CopyableField`, `safeStorage.js`) | Client-side E2EE key storage & decryption (`PLAN-F-06.md`, `PLAN-F-08.md`, `PLAN-F-10.md`) |

---

## 2. Screen & Primitive Inventory

| Route / Trigger | Screen / View | Access / Roles | Shell | Primary Purpose |
|---|---|---|---|---|
| Global Uncaught Error | Global React Error Boundary Crash Screen | Any user | Standalone | Catch render/runtime crashes safely without white-screening |
| `*` (Unmatched route) | `404 Not Found` | Any user | Standalone / Public | Guide user back to Landing Page or Dashboard |
| `/forbidden` or `403` | `403 Access Denied` | Authenticated / Restricted | Active Shell | Explain missing RBAC/org permission without leaking record metadata |
| Backend `503` / Maintenance | `503 Maintenance / Backend Unavailable` | Any user | Standalone | Inform user during API downtime with retry & status refresh |
| HTTP `401` on protected route | Session Expired Re-Auth Modal | Creator / Org / Platform Admin | Overlay Modal | Allow re-login or draft preservation without losing unsaved work |
| `window` `offline` event | Offline Connectivity Banner | Any user | Persistent Top Bar | Warn immediately when connection drops and prevent blind mutations |
| Wrapper Component | `PageStateWrapper` | All data-fetching views | Embedded | Standardize Skeleton loading, Empty, Filtered-Empty, and Error + Retry |
| Modal Trigger | `ConfirmActionDialog` | Creators / Admins | Overlay Modal | Guard destructive or irreversible actions (including typed confirmation) |
| Route Leave / `beforeunload` | `UnsavedChangesGuard` | Builder / Settings / Template Editor | Overlay Modal | Prevent accidental data loss on navigation or tab close |

---

## 3. Screen-by-Screen Specifications

### 3.1 Layout Shells (`PublicLayout`, `CreatorShell`, `MinimalParticipantShell`, `PresentationShell`)

- **Design System Alignment:**
  - Warm white canvas (`#FFFDF9`), crisp white panels (`#FFFFFF`), warm border (`#F2E5DF`), Crimson Red primary (`#D32F2F` + `#FFFFFF` text), Golden Yellow accent (`#F5B700` + `#1F1A17` dark ink).
  - Cards/dialogs `borderRadius: 24px`, inputs `14px`, pill buttons/chips `999px`.
- **Navigation Anatomy:**
  - `PublicLayout`: Sticky frosted-white `PublicNavbar` (`74px` height, mobile drawer at `<900px`) + footer.
  - `CreatorShell`: Sticky desktop sidebar (`276px` wide) with bottom workspace/account block + mobile drawer + top header bar with breadcrumb/title and Landing link. Unimplemented phase routes remain clearly marked or disabled cleanly without broken dead clicks.
  - `MinimalParticipantShell`: Zero distraction—centered `maxWidth="sm"` / `"md"` container, `BrandLogo` (non-navigating or confirm-before-leaving during active assessment), privacy mode badge, no creator navigation links.
  - `PresentationShell`: Full-bleed dark-free high-contrast projector layout (`100vw × 100vh`) with `Exit Presentation` pill and keyboard shortcut hint bar.

### 3.2 Global React Error Boundary Crash Screen

- **Entry & Anatomy:** Wraps the root `<App />` and optionally each major route subtree so a crash in a chart or builder widget does not destroy the whole shell.
- **Content:** Rounded white card (`24px`) with soft red alert badge (`#FFF1F1`), friendly title ("Something unexpected happened"), short reassurance that local drafts remain safe where supported, **Try Again** (resets error boundary state), **Reload App** (`window.location.reload()`), and **Return Home** (`/`).
- **Security Rule:** Never render raw JS stack traces, internal API URLs, or storage keys in production UI; log structured error details only in dev mode or to a sanitized diagnostic boundary ID.

### 3.3 `404 Not Found` (`*`) & `403 Access Denied` (`/forbidden`)

- **`404 Not Found`:** Centered rounded card (`404` in `#D32F2F`, clear message, primary pill button `Return to Landing Page`, secondary pill `Join an Assessment` if user likely mistyped `/a/:slug`).
- **`403 Access Denied`:** Triggered when route guard or API `403` rejects an action. Displays role-neutral copy ("You do not have permission to view this resource")—never confirms whether a private assessment ID exists. Actions: `Back to Dashboard` or `Switch Account`.

### 3.4 `503 Maintenance / Backend Unavailable`

- **Entry:** Triggered when `/api/v1/health` returns `503` or repeated network errors block initial app bootstrap.
- **Anatomy:** Rounded yellow-accent notice card (`#FFF9E6`, `#F6E2A3` border), `Retry Connection` button with cooldown spinner, and automatic retry indicator.

### 3.5 Session Expired Re-Auth Modal

- **Entry:** Any authenticated API request returning `401 Unauthorized` while a creator session was previously active.
- **Behavior:**
  1. Immediately snapshots any registered dirty form state to `safeStorage` (`sessionStorage`) under a scoped draft key before clearing auth state.
  2. Opens a non-dismissible modal offering **Sign In Again** (inline quick re-auth or redirect to `/login?redirect=<sanitized_current_path>`) or **Export / Copy Unsaved Work** (for long forms like the Builder).

### 3.6 Shared Defensive Primitives

- **`PageStateWrapper`:** Accepts `{ isLoading, isError, error, isEmpty, isFilteredEmpty, onRetry, onClearFilters, skeleton, emptyState, children }`. Ensures no view ever renders blank white space or raw `undefined` properties.
- **`ConfirmActionDialog`:** Supports `variant: 'standard' | 'destructive'`. When `requireConfirmText` is set (e.g., `"DELETE"` or assessment slug), disables the confirm button until exact match. Disables both action buttons while async `onConfirm` promise is pending.
- **`ToastProvider`:** Stacks max 3 notifications, caps copy at 3 lines, deduplicates identical error messages within `3s`, uses `role="status"` / `aria-live="polite"` (and `"assertive"` for critical failures).

### 3.7 Global UI State & Error Matrix

| Condition / HTTP Code | Frontend Detection | UI Presentation | Exact User Recovery Action |
|---|---|---|---|
| Loading / Initial Fetch | `isLoading === true` | Rounded MUI `Skeleton` matching target card/table geometry | Wait or cancel route |
| Empty (0 records) | `data.length === 0 && !hasFilters` | Soft warm-white empty card with clear primary CTA | Click primary creation CTA |
| Filtered Empty | `data.length === 0 && hasFilters` | Neutral card stating active filters matched 0 items | Click `Clear Filters` pill |
| `401` Session Expired | `apiRequest` status `401` on authed call | Session Expired Modal + draft snapshot preserved | Re-authenticate and resume |
| `403` Forbidden | `apiRequest` status `403` | `403 Access Denied` panel/banner (no existence leak) | Return to Dashboard or request access |
| `404` Not Found | Unmatched route or API `404` | `404 Not Found` rounded card | Navigate to `/` or `/dashboard` |
| `422` Validation | `apiRequest` status `422` | Field-level helper text + top error summary banner | Correct highlighted inputs |
| `429` Rate Limited | `apiRequest` status `429` | Warning banner parsing `Retry-After` seconds with live countdown | Wait for countdown then retry |
| `5xx` / Timeout / Offline | `fetch` throw, `AbortError` timeout, `!navigator.onLine` | Offline banner or inline `Error + Retry` card (preserving inputs) | Restore connection and click `Retry` |

---

## 4. Defensive Programming & Resilience Specification

1. **Standardized Fetch Transport (`services/api.js`):**
   - Attach `AbortController` timeout (default `15s` for standard reads/writes, configurable for file uploads/exports) and route-unmount cleanup so stale requests never call `setState` after navigation.
   - Normalize all errors into a typed `ApiError { status, code, message, fieldErrors, retryAfter }` object so UI components never assume `err.message` is user-safe.
   - Attach `Accept: application/json` and `X-Requested-With: XMLHttpRequest`; handle Laravel Sanctum `419` CSRF token mismatch with at most **one** automatic `/sanctum/csrf-cookie` refresh and retry before surfacing an error.
2. **Double-Submit Mutex:** All async action buttons track `isSubmitting` in ref/state and ignore rapid repeat clicks or `Enter` key repeats while in flight.
3. **Safe Storage Wrapper (`utils/safeStorage.js`):** Wrap `localStorage` and `sessionStorage` in `try/catch` to survive private-browsing restrictions, `SecurityError`, `QuotaExceededError`, and corrupt JSON payloads (`JSON.parse` failure falls back to `null` and purges corrupt key).
4. **Open-Redirect Prevention (`utils/sanitizeRedirect.js`):** Any `?redirect=` URL query param must pass `startsWith('/') && !startsWith('//') && !includes(':')` before navigation; otherwise fallback to `/dashboard`.
5. **Accessibility & Focus Management:** Preserve keyboard focus order when opening/closing drawers and dialogs; ensure `>= 4.5:1` contrast on every text/badge combination (specifically dark `#1F1A17` ink on `#F5B700` yellow).

---

## 5. Frontend ↔ Backend API Contract

| Endpoint | Method | Purpose | Error / Edge Handling |
|---|---|---|---|
| `/api/v1/health` | `GET` | Service & DB driver status check | `503` triggers Maintenance state; `AbortError` on unmount ignored |
| `/sanctum/csrf-cookie` | `GET` | Initialize CSRF cookie for stateful Sanctum flows | Single auto-retry on `419`; surface banner if cookies blocked |

---

## 6. Target Component & File Map (`client/src/`)

```text
client/src/
├── components/
│   ├── BrandLogo.jsx                  # Existing monogram + wordmark
│   ├── PublicNavbar.jsx               # Existing responsive public navbar
│   ├── CreatorShell.jsx               # Existing creator sidebar & header shell
│   ├── MinimalParticipantShell.jsx    # Planned distraction-free participant wrapper
│   ├── PresentationShell.jsx          # Planned full-screen live projection shell
│   ├── ErrorBoundary.jsx              # Planned global + subtree crash boundary
│   ├── OfflineBanner.jsx              # Planned network status banner
│   ├── PageStateWrapper.jsx           # Planned skeleton/empty/error state wrapper
│   ├── ConfirmActionDialog.jsx        # Planned standard + typed destructive confirm modal
│   ├── SessionExpiredModal.jsx        # Planned 401 recovery modal
│   └── CopyableField.jsx              # Planned clipboard copy input + fallback
├── pages/
│   ├── ForbiddenPage.jsx              # Planned 403 view
│   ├── MaintenancePage.jsx            # Planned 503 view
│   └── NotFoundPage.jsx               # Existing 404 view
├── providers/
│   └── ToastProvider.jsx              # Planned global deduplicated snackbar queue
├── services/
│   └── api.js                         # Existing fetch wrapper (expand with ApiError, timeouts, 419/401 hooks)
└── utils/
    ├── safeStorage.js                 # Planned QuotaExceeded/JSON-safe storage wrapper
    └── sanitizeRedirect.js            # Planned open-redirect guard
```

---

## 7. E2E Verification & Acceptance Scenarios

1. **Error Boundary Recovery:** Inject a render throw in a child route → verify Global Error Boundary renders rounded fallback without raw stack trace → click `Try Again` / `Return Home` and verify recovery.
2. **Offline & Timeout Resilience:** Toggle browser offline mid-session → verify `OfflineBanner` appears immediately, mutation buttons show safe feedback, and `Retry` succeeds when back online.
3. **Open-Redirect Block:** Visit `/login?redirect=https://evil.example` → verify sanitizer rejects external URL and redirects to `/dashboard`.
4. **401 Draft Preservation:** Trigger `401` while editing a dirty form → verify `SessionExpiredModal` preserves local draft snapshot and restores it after re-auth.
5. **Responsive & Contrast QA:** Verify all shells (`PublicLayout`, `CreatorShell`, `MinimalParticipantShell`) at `390×844`, `768×1024`, `1366×768`, `1440×900`, and `1920×1080` with zero horizontal overflow and readable contrast on all red/yellow/white surfaces.
