# PLAN-F-05 — Questionnaire & Assessment Builder

**Status:** Planned  
**Target Phase:** Phase 1 (Core Builder) → Phase 2 (Privacy/E2EE Settings) → Phase 3 (Weighted Scoring & Templates)  
**Dependencies:** `PLAN-F-01` (`UnsavedChangesGuard`, `ConfirmActionDialog`, `safeStorage`), `PLAN-F-04`, Laravel `/api/v1/assessments/*`, `/api/v1/questions/*`  
**References:** [`PLAN-F-00.md`](PLAN-F-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§4, 6, 8, 12 (FR-003, FR-006, FR-010, FR-016), 18

---

## 1. Module Goal & Boundaries

Enable creators to configure assessment metadata, build multi-section questionnaires across all **14 supported question types**, define validation/conditional logic/weighted scoring, configure availability schedules and privacy rules, preview the exact participant view, and publish safely.

| In Scope | Out of Scope |
|---|---|
| New Assessment Setup Wizard (`/assessments/new`) | Editing reusable standalone templates (`/templates/:id/edit`, `PLAN-F-07.md`, though shared editor components are reused) |
| Multi-tab / sectioned Assessment Builder (`/assessments/:id/builder`) | Live session host controls (`PLAN-F-09.md`) |
| All 14 Question Type Editors + Conditional Logic + Scoring | Live participant submission (`PLAN-F-06.md`) |
| Interactive Preview Mode (`/assessments/:id/preview`) | Viewing submitted responses (`PLAN-F-08.md`) |
| Pre-Publish Readiness Checklist & Publish Modal | |

---

## 2. Screen Inventory

| Route | Screen / View | Access / Roles | Shell | Primary Purpose |
|---|---|---|---|---|
| `/assessments/new` | New Assessment Wizard | Authenticated Creator | `CreatorShell` | Choose blank vs. template, execution mode, and privacy mode |
| `/assessments/:id/builder` | Assessment Builder Workspace | Owner / Editor | `CreatorShell` (focused editor mode) | Configure info, sections/questions, scoring, participation, privacy, schedule |
| Drawer inside Builder | Question Bank Import Drawer | Owner / Editor | Side Drawer | Insert reusable questions (detached copy or linked definition) |
| Modal inside Builder | Save as Reusable Template Dialog | Owner / Editor | Overlay Modal | Snapshot current structure into a new template (`PLAN-F-07.md`) |
| `/assessments/:id/preview` | Interactive Preview Mode | Owner / Editor | Preview Frame (Desktop / Mobile toggle) | Test flow, conditional rules, and validation without saving responses |
| Modal on Publish | Pre-Publish Readiness & Publish Modal | Owner / Editor | Overlay Modal | Run blocking checks and confirm publication |

---

## 3. Screen-by-Screen Specifications

### 3.1 New Assessment Wizard (`/assessments/new`)

- **Steps / Sections:**
  1. Title & Description.
  2. Source: **Blank Assessment** or **From Template** (opens template picker pinned to immutable version).
  3. Execution Mode: **Structured (Asynchronous)** or **Live (Synchronous)**.
  4. **Privacy & Participation Mode:** Cards for `Identified`, `Anonymous + Visible Membership`, and `Fully Anonymous` with an explicit warning: *"Participation mode cannot be changed once responses are accepted."*

### 3.2 Assessment Builder Workspace (`/assessments/:id/builder`)

- **Layout Anatomy (Responsive):**
  - **Sticky Top Action Bar:** Assessment title, save status pill (`All changes saved` / `Saving...` / `Unsaved local draft` / `Save failed — Retry`), `Preview`, and primary red `Publish` button.
  - **Left/Top Section Navigation:** `1. Info & Consent`, `2. Questions & Sections`, `3. Scoring`, `4. Participation & Limits`, `5. Privacy & Encryption`, `6. Schedule & Timer`.
  - **Main Editor Canvas:** Rounded white cards (`24px`) with clear borders (`#F2E5DF`).
- **14 Supported Question Type Editors (`PROJECT-SPECS.md` §4.1):**
  1. `Multiple Choice` (single select options, min 2 options, optional "Other")
  2. `Multiple Select` (min/max selectable constraints)
  3. `Short Answer` (min/max char length, regex/email/number preset validation)
  4. `Long Answer` (max char length, free-text privacy caution hint)
  5. `True/False`
  6. `Yes/No/N/A`
  7. `Rating Scale` (1–5 / 1–10, icon/numeric labels)
  8. `Likert Scale` (configurable agreement anchors, e.g. 5-point or 7-point)
  9. `Linear Scale` (min/max integer bounds + low/high labels)
  10. `Dropdown` (predefined choices)
  11. `Checkbox` (single boolean consent/confirmation or multi-check)
  12. `Date` (min/max date range)
  13. `Ranking` (ordered items list, min 2 items)
  14. `File Attachment` (allowed MIME presets PDF/Images/Docs, max file size MB, max files)
- **Builder Capabilities:**
  - Sections & subsections: add, collapse, rename, reorder.
  - Questions: drag-and-drop handle **plus** accessible `Move Up` / `Move Down` / `Duplicate` / `Delete` buttons.
  - **Conditional Visibility Editor:** `Show this question when [Previous Question] [equals / not equals / contains] [Option]` — only allows referencing *earlier* questions to structurally prevent cycles.
  - **Scoring & Weighting:** Enable/disable scoring per assessment; assign point values per option/answer and question weight (`0.0`–`100.0`).
  - **Schedule & Capacity:** `starts_at` and `ends_at` date-time pickers displaying the creator's local IANA timezone explicitly alongside UTC preview, `response_capacity`, `participant_capacity`, `max_attempts`, and `allow_incomplete_submission`.

### 3.3 Interactive Preview Mode (`/assessments/:id/preview`)

- Renders the exact `MinimalParticipantShell` runner (`PLAN-F-06.md`) in an interactive dry-run mode with a top yellow **PREVIEW MODE — Responses are not submitted** banner and a `Desktop | Mobile (390px)` width switcher so creators can test conditional logic and validation before publishing.

### 3.4 Pre-Publish Readiness Checklist & Modal

- Blocks publishing until all hard checks pass:
  - At least 1 section and 1 valid question.
  - Every choice/dropdown/ranking question has `>= 2` non-empty unique options.
  - If `ends_at` and `starts_at` are both set, `ends_at > starts_at`.
  - If E2EE is enabled (Phase 2), creator has configured an active encryption public key (`PLAN-F-03.md`).
  - Consent/privacy notice text is non-empty.

### 3.5 UI State & Error Matrix

| Condition / HTTP Code | UI Behavior | Exact Recovery Action |
|---|---|---|
| Initial Load | Skeleton workspace matching left nav + editor cards | Wait or cancel |
| Debounced Autosave Pending | Subtle spinner + "Saving draft..." in sticky bar | Wait (`1.5s` debounce) |
| Autosave Offline / Network Error | Red status pill "Offline — saved locally" (backed up to `safeStorage`) | Click `Retry Save` when back online |
| `409 Conflict` (Edited in another tab/session) | Non-destructive conflict banner comparing local vs. server timestamp | Choose `Reload Server Version` or `Overwrite with Local` |
| `409` / Post-Publish Mutation Attempt | Builder enters **Locked Structure Mode** (only schedule/capacity/close allowed; questions read-only) | Click `Clone as New Draft` to make structural edits |
| `422` Validation Errors on Save/Publish | Jump to and expand the section containing the invalid question + highlight fields | Fix highlighted question/schedule field |
| Conditional Logic Cycle / Deleted Trigger | Inline yellow warning on dependent question ("Trigger question was deleted") | Re-bind or remove rule |
| Unsaved Changes Leave Attempt | `UnsavedChangesGuard` modal (`Stay & Save`, `Discard Changes`) | Save or intentionally discard |

---

## 4. Defensive Programming & Resilience Specification

1. **Crash-Recovery Local Draft Buffer:** Every builder edit mirrors a timestamped snapshot to `safeStorage` (`localStorage` keyed by `voxera:builder-draft:${id}:v1`). If the browser crashes or `401` expires mid-edit, reopening the builder detects newer local unsaved changes and offers `Restore Unsaved Draft` vs. `Discard`.
2. **Post-Publish Structural Integrity Lock:** Once `status === 'published'` (or `accepted_responses > 0`), the UI disables deleting questions, changing question types, or altering participation mode—preventing invalidation of already-collected responses.
3. **Acyclic Conditional Visibility Guard:** Condition dropdowns strictly filter candidate trigger questions to those appearing *earlier* in section/question order; reordering a trigger question below a dependent question triggers an immediate validation warning and highlights the broken dependency.
4. **Accessible Reordering:** Drag-and-drop (`@dnd-kit` or equivalent) must always be paired with keyboard-accessible `Move Up` / `Move Down` controls and `aria-live` announcements (`"Moved Question 3 to position 2"`).
5. **Timezone Ambiguity Prevention:** Always display the user's detected IANA timezone (e.g., `Asia/Manila (UTC+8)`) next to schedule pickers and convert unambiguously to ISO-8601 UTC strings before API submission.

---

## 5. Frontend ↔ Backend API Contract

| Endpoint | Method | Purpose | Error / Edge Handling |
|---|---|---|---|
| `/api/v1/assessments` | `POST` | Create new draft assessment (or from template version) | `422` field validation |
| `/api/v1/assessments/{id}` | `GET` / `PATCH` | Load full builder tree / save metadata, schedule, privacy, lock-version (`updated_at`) | `409` optimistic concurrency mismatch |
| `/api/v1/assessments/{id}/sections` | `PUT` | Sync sections & question order | `409` if published |
| `/api/v1/questions` | `GET` / `POST` / `PATCH` / `DELETE` | Manage questions / import from Question Bank | `422` invalid question schema |
| `/api/v1/assessments/{id}/publish` | `POST` | Validate readiness server-side & transition to `Published` / `Scheduled` | `422` checklist failures |

---

## 6. Target Component & File Map (`client/src/`)

```text
client/src/
├── components/builder/
│   ├── BuilderTopBar.jsx              # Save state, Preview, Publish triggers
│   ├── BuilderSectionNav.jsx          # Sticky section navigation + error badges
│   ├── SectionCard.jsx                # Collapsible section container
│   ├── QuestionEditorCard.jsx         # Wrapper with reorder/duplicate/delete + conditional toggle
│   ├── QuestionTypeRegistry.js        # Registry mapping all 14 types -> editor + validator + preview
│   ├── QuestionBankDrawer.jsx         # Slide-out bank picker
│   ├── ScoringConfigPanel.jsx         # Weighted scoring editor
│   ├── PrivacySchedulePanel.jsx       # Privacy mode, E2EE key binding, capacity, timezone schedule
│   └── PublishChecklistDialog.jsx     # Pre-publish gate modal
├── pages/
│   ├── NewAssessmentWizardPage.jsx    # /assessments/new
│   ├── AssessmentBuilderPage.jsx      # /assessments/:id/builder
│   └── AssessmentPreviewPage.jsx      # /assessments/:id/preview
└── utils/
    └── builderValidation.js           # Client readiness, cycle detection, date checks
```

---

## 7. E2E Verification & Acceptance Scenarios

1. **All 14 Question Types Lifecycle:** Create one question of each of the 14 types, configure validation and weights, save draft, reload page, and confirm full persistence and preview rendering.
2. **Conditional Logic Dependency Guard:** Set Q3 visible when Q1 == "Yes" → attempt to drag Q1 below Q3 → verify defensive warning flags broken order and blocks publish until resolved.
3. **Post-Publish Lock:** Publish an assessment → reload `/assessments/:id/builder` → verify structural question deletions/type changes are disabled and `Clone as New Draft` works cleanly.
4. **Autosave Offline Recovery:** Disconnect network, edit question title, reload tab → verify local crash-recovery banner restores the offline edit and syncs on reconnect.
5. **Concurrent Tab Conflict:** Open same draft in two tabs, save Tab A, edit & save Tab B → verify `409 Conflict` banner lets user inspect/resolve without silent data overwrite.
