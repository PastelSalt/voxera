# PLAN-F-09 — Live Assessment Sessions & Voxera Event Mode

**Status:** Planned  
**Target Phase:** Phase 4 (Synchronous Polling, QR Sessions & Multi-Session Events)  
**Dependencies:** `PLAN-F-01` (`PresentationShell`, `CreatorShell`), `PLAN-F-06` (`QuestionRenderer`, `safeStorage`), Laravel `/api/v1/events/*`, `/api/v1/sessions/*`, WebSocket / Polling fallback  
**References:** [`PLAN-F-00.md`](PLAN-F-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§6.2, 7, 12 (FR-021, FR-022), 18

---

## 1. Module Goal & Boundaries

Power synchronous classroom/workshop **Live Assessment Sessions** and multi-session **Voxera Event Mode** (conferences, seminars, multi-speaker tracks)—including host controls, projector-ready live displays, event-wide attendee hubs, and offline-resilient mobile submission queueing under crowded Wi-Fi.

| In Scope | Out of Scope |
|---|---|
| Live Sessions Console (`/live`) & Host Control Room (`/live/:sessionId`) | Authoring underlying assessment questions (`PLAN-F-05.md`) |
| Presentation Display Mode (`/live/:sessionId/present`) | Deep asynchronous historical comparisons (`PLAN-F-08.md`) |
| Events Directory (`/events`) & Event Control Dashboard (`/events/:eventId`) | Backend WebSocket broadcasting & atomic event capacity (`PLAN-B-05`) |
| Public Event Hub (`/e/:eventSlug`) | |
| Live Participant Runner (`/live/join`, `/l/:code`) with local retry queue | |

---

## 2. Screen Inventory

| Route | Screen / View | Access / Roles | Shell | Primary Purpose |
|---|---|---|---|---|
| `/live` | Live Sessions Console | Authenticated Creator | `CreatorShell` | List active/scheduled/past live sessions and launch new session |
| `/live/:sessionId` | Live Host Control Room | Owner / Host | `CreatorShell` | Manage access code, QR modal, timer, live response counter, reveal & leaderboard toggles |
| `/live/:sessionId/present` | Presentation Display Mode | Owner / Host | `PresentationShell` | Full-screen projector view (large QR, live counter, live Recharts aggregates) |
| `/events` | Events Directory | Authenticated Organizer | `CreatorShell` | Create and manage multi-session events |
| `/events/:eventId` | Event Control Dashboard | Organizer | `CreatorShell` | Configure event metadata, manage speaker sessions, per-session QR, activate/close, export event report |
| `/e/:eventSlug` | Public Event Hub | Public Attendees | `MinimalParticipantShell` | Mobile-first list of event sessions (Open / Upcoming / Closed) with one-tap participation |
| `/live/join`, `/l/:code` | Live Participant Runner | Public Attendees | `MinimalParticipantShell` | Join by 6-char session code/QR, answer live questions, queue & retry safely |

---

## 3. Screen-by-Screen Specifications

### 3.1 Live Host Control Room (`/live/:sessionId`)

- **Controls:**
  - **Session Status Pill:** `Waiting` | `Active` | `Paused` | `Closed`.
  - **Access Code & QR:** Prominent 6-character code + `Show Fullscreen QR` / `Open Presentation Mode` (`/live/:sessionId/present`).
  - **Live Response Counter:** Real-time accepted count + capacity meter + connection indicator (`Live Connected` | `Polling Fallback` | `Reconnecting...`).
  - **Host Actions:** `Activate Session`, `Add +1 Min`, `Pause / Resume`, `Toggle Live Results`, `Toggle Optional Leaderboard` (only if identified/nicknamed quiz mode), and `Close Session Now` (with `ConfirmActionDialog`).

### 3.2 Presentation Display Mode (`/live/:sessionId/present`)

- **Projector-Optimized UI (`PresentationShell`):**
  - High-contrast white/warm-white surface with bold Crimson Red (`#D32F2F`) headers and Golden Yellow (`#F5B700`) accent bars—legible from the back of a lecture hall.
  - Split view: Left panel shows large QR code + join URL + 6-character code + live participant response counter; Right panel shows live aggregate charts (or "Waiting for minimum responses..." blur if small-group protection threshold applies!).
  - **Keyboard Shortcuts:** `F` (Fullscreen), `R` (Toggle Reveal Results), `Space` (Pause/Resume Timer), `Esc` (Exit to Control Room).

### 3.3 Events Directory & Event Control Dashboard (`/events` & `/events/:eventId`)

- **Scenario (`PROJECT-SPECS.md` §7.2):** Organizer creates *University Technology Conference*, attaches *Session A: Keynote*, *Session B: Workshop*, etc., each linked to an assessment.
- **Dashboard Capabilities:**
  - Copy **Event-Wide Hub Link** (`/e/:eventSlug`) + download **All-Session QR Sheet (Printable View)**.
  - Session rows with one-click `Activate`, `Close`, `View QR`, `Open Presenter`, and `Export Event Report`.

### 3.4 Public Event Hub (`/e/:eventSlug`)

- Mobile-first list of sessions grouped by `Live Now`, `Upcoming`, and `Completed`, allowing conference attendees to tap any active session and respond immediately without logging in.

### 3.5 Live Participant Runner (`/live/join`, `/l/:code`) & Local Queue

- **6-Char Code Entry:** Auto-uppercases, ignores spaces/hyphens, validates format before querying.
- **Temporary Wi-Fi Drop Resilience (`PROJECT-SPECS.md` §7.3):**
  - If submission fails due to network drop or `503` during a crowded conference spike, store `{ slug/code, payload, idempotencyKey, queuedAt }` in `safeStorage` (`localStorage`) and display a yellow **Submission Queued Locally — Will auto-retry when signal returns** card with manual `Retry Now` button.
  - Automatically flushes queue with **exponential backoff + random jitter** (`2s–15s`) when `window` `online` fires—preventing synchronized thundering-herd spikes against Laravel/Neon!

### 3.6 UI State & Error Matrix

| Condition / Error | Screen(s) | UI Behavior | Exact Recovery Action |
|---|---|---|---|
| WebSocket Disconnect | Host / Present | Yellow indicator switches silently to jittered HTTP polling (`5s–8s`) | Automatic recovery; manual `Sync Now` available |
| `404` Invalid Session Code | `/live/join` | Inline error: "No active session found for code XYZ123" | Re-enter code or scan QR again |
| Session Closed Mid-Answer | `/l/:code` | Non-destructive notice: "Host closed this session" (preserves local answers for review) | Exit to Event Hub (`/e/:eventSlug`) |
| Capacity Reached (`409`) | `/l/:code` | Clear capacity-full card (atomic server enforcement) | Return to Event Hub |
| Conference Wi-Fi Drop on Submit | `/l/:code` | Local queued-submission banner + jittered auto-retry + `Idempotency-Key` | Keep tab open or click `Retry Now` |
| Small-Group Privacy Active | `/present` | Hide live bar breakdown until `N >= min_group_size` (only show count) | Wait for more responses |

---

## 4. Defensive Programming & Resilience Specification

1. **Thundering Herd Prevention:** Never fire simultaneous `setInterval` polls at exact `5000ms` across 500 attendees; add randomized jitter (`±30%`) on reconnects, polling fallbacks, and queued submission retries.
2. **Idempotent Offline Queue:** Every queued live submission carries a persistent `Idempotency-Key` and removes itself from `localStorage` only after receiving HTTP `200`/`201` (or terminal `409` duplicate/closed).
3. **Host Control Rollback:** If `Activate` or `Close Session` fails (`5xx`/`409`), revert the host UI toggle immediately and refresh authoritative session state from the server.
4. **Projector Privacy Guard:** Presentation Mode suppresses individual free-text scrolling or small-group breakdowns by default unless explicitly toggled by the host and permitted by the assessment's privacy configuration.

---

## 5. Frontend ↔ Backend API Contract

| Endpoint | Method | Purpose | Error / Edge Handling |
|---|---|---|---|
| `/api/v1/events` | `GET` / `POST` | List/create events | `422` validation |
| `/api/v1/events/{id}` | `GET` / `PATCH` | Event detail + sessions | `403` / `404` |
| `/api/v1/events/{id}/sessions` | `GET` / `POST` | List or attach session to event | `422` |
| `/api/v1/sessions/{id}/activate` | `POST` | Open live session & generate/activate code | `409` invalid transition |
| `/api/v1/sessions/{id}/close` | `POST` | Close live session cleanly | `409` already closed |
| `/api/v1/public/events/{slug}` | `GET` | Public attendee event hub schedule | `404` |
| `/api/v1/public/live/{code}` | `GET` / `POST` | Join live session / submit with `Idempotency-Key` | `404` / `409` closed or full / `429` |

---

## 6. Target Component & File Map (`client/src/`)

```text
client/src/
├── components/live/
│   ├── LiveConnectionBadge.jsx        # WebSocket vs Polling vs Offline indicator
│   ├── SessionQrModal.jsx             # Quick QR + 6-char code modal
│   ├── LiveAggregateChart.jsx         # High-contrast projector Recharts view
│   └── OfflineSubmissionQueueBar.jsx  # Local queue status + manual retry trigger
├── pages/
│   ├── LiveSessionsPage.jsx           # /live
│   ├── LiveHostControlPage.jsx        # /live/:sessionId
│   ├── LivePresentPage.jsx            # /live/:sessionId/present
│   ├── EventsListPage.jsx             # /events
│   ├── EventControlPage.jsx           # /events/:eventId
│   ├── PublicEventHubPage.jsx         # /e/:eventSlug
│   └── LiveParticipantPage.jsx        # /live/join & /l/:code
└── utils/
    └── submissionQueue.js             # Jittered backoff + Idempotency-Key local queue
```

---

## 7. E2E Verification & Acceptance Scenarios

1. **Conference Event Flow:** Create Event → add 2 Sessions → open `/e/:eventSlug` on phone (`390px`) → join Session A → verify live counter increments on Host Control Room & Presentation Mode.
2. **WebSocket Drop → Polling Fallback:** Sever WebSocket connection while Presentation Mode is open → verify badge switches to Polling Fallback and live count continues updating without page reload.
3. **Offline Queue & Idempotent Flush:** Turn network off on `/l/:code` → click Submit → verify local queued banner appears → restore network → verify jittered auto-retry submits once and clears local queue.
4. **Mid-Answer Session Closure:** Host clicks `Close Session Now` while participant is on `/l/:code` → participant clicks Submit → verify graceful `Session Closed` recovery card.
