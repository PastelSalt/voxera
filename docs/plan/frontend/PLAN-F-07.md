# PLAN-F-07 — Templates, Immutable Versioning & Question Bank

**Status:** Planned  
**Target Phase:** Phase 3 (Evaluation & Reusability)  
**Dependencies:** `PLAN-F-01`, `PLAN-F-05` (shared `SectionCard`, `QuestionEditorCard`, `QuestionTypeRegistry`), Laravel `/api/v1/templates/*`, `/api/v1/questions/*`  
**References:** [`PLAN-F-00.md`](PLAN-F-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§4.3, 5, 12 (FR-016, FR-017), 18

---

## 1. Module Goal & Boundaries

Enable creators and organizations to manage a reusable **Question Bank** and **Assessment Templates** with strict **immutable template versioning** (`v1.0`, `v1.1`, ...) so updating a template never silently mutates historical assessments.

| In Scope | Out of Scope |
|---|---|
| Templates Library (`/templates`) | Editing individual live assessment instances (`PLAN-F-05.md`) |
| Template Detail & Immutable Version History (`/templates/:id`) | Evaluation framework licensing/catalog admin (`PLAN-F-10.md`) |
| Template Editor (`/templates/:id/edit`) | Results comparison charts (`PLAN-F-08.md`) |
| Template JSON Import / Export | |
| Reusable Question Bank (`/question-bank`) | |

---

## 2. Screen Inventory

| Route | Screen / View | Access / Roles | Shell | Primary Purpose |
|---|---|---|---|---|
| `/templates` | Templates Library | Authenticated Creator / Org Admin | `CreatorShell` | Browse My Templates, Organization Shared, and Global Catalog; search/filter/create |
| `/templates/:id` | Template Detail & Version History | Owner / Shared Viewer | `CreatorShell` | Inspect pinned versions (`v1.0`, `v1.1`), view diff summary, `Use Template`, Export, Duplicate, Archive |
| `/templates/:id/edit` | Template Version Editor | Owner / Org Admin | `CreatorShell` | Author a new draft version and publish as next immutable `vX.Y` |
| Modal | Import Template JSON Dialog | Authenticated Creator | Overlay Modal | Upload & validate `.json` template schema before creating draft |
| `/question-bank` | Question Bank | Authenticated Creator / Org Admin | `CreatorShell` | Create, tag, search, filter, and archive reusable base question definitions |
| Modal | Question Definition Editor Modal | Owner | Overlay Modal | Edit base wording/options while warning where question is reused |

---

## 3. Screen-by-Screen Specifications

### 3.1 Templates Library (`/templates`)

- **Tabs:** `My Templates`, `Organization`, `Global Templates`, `Archived`.
- **Card Anatomy:** Template title, category tag, latest published version pill (`v1.2`), usage count (`Used in 4 assessments`), and quick actions (`Use Template` -> `/assessments/new?templateId=...&version=...`, `View History`, `Duplicate`).

### 3.2 Template Detail & Version History (`/templates/:id`)

- **Version Selector & Immutability Notice:** Yellow/white banner clearly states: *"Published versions are immutable. Assessments created from v1.0 stay on v1.0 even after v1.1 is published."*
- **Version Timeline Table:** Lists `Version`, `Published Date`, `Author`, `Change Summary`, `Assessments Using`, and `Preview` / `Use This Version` / `Export JSON`.
- **Operations (`PROJECT-SPECS.md` §5.1):** Create, Duplicate, Edit (creates new draft version), Archive, Import, Export, Share (with Org), Publish version.

### 3.3 Template Editor (`/templates/:id/edit`)

- Reuses `PLAN-F-05` Builder components (`SectionCard`, `QuestionEditorCard`, `ScoringConfigPanel`) without assessment-specific schedule/capacity controls.
- **Publish New Version Dialog:** Prompts for Semantic Version bump (`Minor v1.x` vs. `Major v2.0`) and required `Change Summary` note before locking the snapshot.

### 3.4 Template JSON Import Dialog

- Accepts `.json` file drag/select (max `2MB`), parses safely inside `try/catch`, validates against expected template schema (`schema_version`, `sections`, supported `question_type` enum), and displays exact path-level errors (e.g. `sections[0].questions[2].type: unsupported type "matrix"`) without crashing.

### 3.5 Question Bank (`/question-bank`)

- **Separation of Definition vs. Assessment Config (`PROJECT-SPECS.md` §4.3):** Base questions store title, description, type, default options, and tags; assessment-specific weights, conditional rules, and display order live per assessment.
- Shows `Used in N templates / M assessments` badge; deleting a referenced question is blocked or converted to `Archive` so existing templates don't break.

### 3.6 UI State & Error Matrix

| Condition / HTTP Code | UI Behavior | Exact Recovery Action |
|---|---|---|
| Loading | Skeleton grid/table | Wait |
| Empty Library / Bank | Clear empty state with `Create Template` / `Import JSON` or `Add Question` | Click CTA |
| Attempt to Edit Published Version | Automatically opens/prompts `Create Draft v(X+1)` rather than editing published record | Confirm new draft version |
| Malformed / Oversized JSON Import | Client rejects before upload with clear line/schema error list | Fix JSON file or pick valid export |
| `409` Archive / Delete Referenced Item | Friendly warning explaining active usages; offer `Archive Instead` | Archive safely |
| `422` Validation Error | Highlight invalid fields or version conflict | Correct and retry |
| `5xx` / Offline | Preserve draft/editor state + `Retry` button | Retry when online |

---

## 4. Defensive Programming & Resilience Specification

1. **Strict Version Immutability in Client State:** Never allow `PATCH` calls against a published `template_version_id`; editor routes explicitly bind to a mutable `draft_version` or trigger `POST /templates/{id}/versions` fork.
2. **Untrusted JSON Import Sanitization:** Treat imported template JSON as untrusted input—strip unexpected HTML/script tags, validate every question type against `QuestionTypeRegistry`, cap maximum question count (`200`), and reject prototype-pollution keys (`__proto__`, `constructor`).
3. **Export Integrity:** Include `schema_version`, `template_id`, `version`, and `exported_at` metadata in exported JSON so future schema upgrades remain backward-compatible.

---

## 5. Frontend ↔ Backend API Contract

| Endpoint | Method | Purpose | Error / Edge Handling |
|---|---|---|---|
| `/api/v1/templates` | `GET` / `POST` | List/filter templates; create or import template | `422` invalid schema |
| `/api/v1/templates/{id}` | `GET` / `PATCH` | Template detail + all immutable versions; archive/share | `403` / `404` |
| `/api/v1/templates/{id}/versions` | `POST` | Publish new immutable version snapshot | `409` version already exists -> refresh |
| `/api/v1/templates/{id}/duplicate` | `POST` | Clone template for independent editing | Double-submit lock |
| `/api/v1/questions` | `GET` / `POST` / `PATCH` / `DELETE` | Question bank CRUD & archive | `409` referenced item -> suggest archive |

---

## 6. Target Component & File Map (`client/src/`)

```text
client/src/
├── components/templates/
│   ├── TemplateCard.jsx               # Library card with version pill & actions
│   ├── TemplateVersionTable.jsx       # Immutable version history list
│   ├── TemplateImportDialog.jsx       # Safe JSON parser & schema validator
│   └── QuestionBankFormDialog.jsx     # Base question definition editor
├── pages/
│   ├── TemplatesLibraryPage.jsx       # /templates
│   ├── TemplateDetailPage.jsx         # /templates/:id
│   ├── TemplateEditorPage.jsx         # /templates/:id/edit
│   └── QuestionBankPage.jsx           # /question-bank
└── services/
    ├── templateService.js
    └── questionBankService.js
```

---

## 7. E2E Verification & Acceptance Scenarios

1. **Immutable Version Pinning:** Create Assessment A from Template `v1.0` → publish Template `v1.1` → verify Assessment A still retains `v1.0` structure while new Assessment B uses `v1.1`.
2. **Malformed JSON Import Guard:** Upload corrupted JSON, oversized file (`>2MB`), and JSON with unknown `question_type` → verify all three are rejected gracefully with actionable messages.
3. **Question Bank Archive Protection:** Attempt to delete a Question Bank item referenced by a published template → verify `Archive` protection preserves template integrity.
