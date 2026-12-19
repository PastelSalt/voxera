# PLAN-F-00 — Frontend Master Plan (Voxera)

**Status:** Draft 1 (2026-12-17)  
**Stack:** React 19 + Vite + Material UI (MUI v6) + React Router DOM v6 (Deployed on Vercel)  
**Source Blueprint:** [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md)

> **Stack Note:** `PROJECT-SPECS.md` §14 originally proposed a Node/Express/MongoDB backend. Voxera uses **Laravel + Neon PostgreSQL** for the backend API while retaining **React + Material UI** on **Vercel** for the frontend.

---

## 1. Product & UX Priorities

1. **Zero-friction accountless participation.** Participants open a link or scan a QR code and respond without registering or logging in.
2. **Transparent privacy disclosures.** Every assessment header clearly states whether participation is **Identified**, **Anonymous with Visible Membership**, or **Fully Anonymous** before any question is answered.
3. **Honest privacy posture.** Never claim absolute anonymity; inform participants when free-text answers or small group sizes can expose context.
4. **Responsive across devices.** Mobile-first participant experience (`390px` phone through `1920px` desktop) paired with a structured creator workspace on desktop and tablet.

---

## 2. Visual Design System (Red–Yellow–White Rounded)

### 2.1 Color Palette

| Role | Token | Hex | Contrast / Usage Rule |
|---|---|---|---|
| Primary Action | `primary.main` | `#D32F2F` | Crimson red for primary CTAs, active tabs, and critical highlights (`#FFFFFF` text) |
| Primary Hover / Dark | `primary.dark` | `#A31F1F` | Hover states, emphasized badges, high-contrast red labels |
| Secondary Accent | `secondary.main` | `#F5B700` | Warm golden yellow for secondary CTAs and highlight pills (**always use `#1F1A17` dark ink; never white text**) |
| Page Canvas | `background.default` | `#FFFDF9` | Soft warm white page background |
| Surface / Card | `background.paper` | `#FFFFFF` | Crisp white cards and workspace panels |
| Primary Text | `text.primary` | `#1F1A17` | Warm charcoal ink for headings and body copy |
| Secondary Text | `text.secondary` | `#5E534F` | Supporting copy, descriptions, captions |
| Soft Red Tint | `brand.redSoft` | `#FFF1F1` | Notice banners, active nav pills, icon wells (`#FAD1D1` border) |
| Soft Yellow Tint | `brand.yellowSoft` | `#FFF9E6` | Status chips, privacy notes, callouts (`#F6E2A3` border) |
| Warm Border | `brand.borderWarm` | `#F2E5DF` | Outlined card borders, dividers, shell frames |

### 2.2 Shape, Typography, and Surface Rules

- **Rounded corners:**
  - Pill buttons & chips: `999px`
  - Cards, dialogs, hero panels: `24px` (`borderRadius: 3`–`6` in MUI spacing)
  - Inputs & inner list rows: `14px`–`16px`
  - Monogram / icon badges: `12px`–`16px`
- **Typography:** `Plus Jakarta Sans` (`700`/`800`) for headings, display copy, and buttons; `Inter` (`400`/`500`/`600`) for body text, tables, and form controls.
- **Surfaces:** Flat elevation (`elevation: 0`) with `1px solid #F2E5DF` outlines and soft shadows only on hero showcases or floating modals.

---

## 3. Application Architecture & Route Map

### 3.1 Route Structure

| Area | Route(s) | Purpose | Target Phase |
|---|---|---|---|
| Public Landing | `/` | Product overview, privacy modes, CTA entry points | Phase 0 (Scaffolded) |
| Participant Entry | `/participate`, `/a/:slug` | Code/slug lookup, disclosure view, questionnaire flow, receipt request | Phase 0–2 |
| Creator Auth | `/login`, `/register` | Creator sign-in and registration (Laravel Sanctum) | Phase 0–1 |
| Creator Workspace | `/dashboard` | Workspace overview, metrics, live API health indicator | Phase 0–1 |
| Assessments & Builder | `/assessments`, `/assessments/new`, `/assessments/:id/edit` | Assessment lifecycle, section/question builder, preview, publish | Phase 1 |
| Templates & Bank | `/templates`, `/question-bank` | Reusable versioned templates and question definitions | Phase 3 |
| Live & Event Mode | `/live`, `/events`, `/events/:id` | Synchronous session console, QR codes, presentation results | Phase 4 |
| Reports & Analytics | `/assessments/:id/results`, `/reports` | Distributions, small-group protection, PDF/CSV/XLSX exports | Phase 3 |
| Settings & Org | `/settings`, `/organization` | Account, encryption key backup/recovery, org membership | Phase 2 / 5 |

### 3.2 Directory Layout (`client/src/`)

```text
client/src/
├── components/       # Shared UI primitives (BrandLogo, PublicNavbar, CreatorShell)
├── pages/            # Route-level views (LandingPage, DashboardPage, ParticipatePage, Auth)
├── services/         # Fetch/API wrappers (api.js) targeting Laravel /api/v1/*
├── utils/            # Client validation, formatting, and future Web Crypto helpers
├── App.jsx           # BrowserRouter route definitions
├── theme.js          # MUI red-yellow-white rounded theme tokens
├── index.css         # Global resets and smooth scroll
└── main.jsx          # React root + ThemeProvider + CssBaseline
```

---

## 4. Key Frontend Subsystems

1. **Theme & Shared UI Kit (`theme.js`, `components/`):** Single source of truth for colors, rounded geometry, navigation shells, and status chips.
2. **API Client & Sanctum Auth State (`services/api.js`):** Typed/structured request helper with standardized JSON error extraction, bearer/cookie auth support, and idempotency-key header support for submissions.
3. **Questionnaire Builder & Question Registry (Phase 1):** Extensible renderer/editor map supporting Multiple Choice, Multiple Select, Short/Long Answer, True/False, Yes/No/N/A, Rating/Likert/Linear Scales, Dropdown, Checkbox, Date, Ranking, and File Attachment.
4. **Client-Side Web Crypto Layer (Phase 2):** Uses browser-native Web Crypto API (AES-256-GCM payload encryption, X25519 key agreement, HKDF) so sensitive response payloads are encrypted on the participant device before upload and decrypted only in authorized creator/viewer sessions.
5. **Analytics & Visualizations (Phase 3):** Recharts components gated by minimum group-size thresholds (`k`-anonymity/small-group suppression).
6. **Offline-Resilient Event Queue (Phase 4):** Local submission queue and retry handling for high-concurrency conference/classroom QR sessions.

---

## 5. Modular E2E Plan Index (`PLAN-F-01` – `PLAN-F-11`)

Every frontend module has its own compartmentalized E2E specification covering screen inventory, red–yellow–white rounded layouts, complete UI error/state matrices, defensive programming guards, API contracts, file maps, and acceptance scenarios:

| Plan ID | Module | Phase | Scope & Deliverables |
|---|---|---|---|
| [`PLAN-F-01`](PLAN-F-01.md) | Shared Foundation, Shells, Navigation & Global Defensive UI | Phase 0–1 | Layout shells, Global Error Boundary, `404`/`403`/`503`, Session Expired modal, Offline banner, `PageStateWrapper`, `ConfirmActionDialog`, `UnsavedChangesGuard`, `safeStorage` |
| [`PLAN-F-02`](PLAN-F-02.md) | Public Landing, Privacy Transparency & Help Pages | Phase 0–2 | Production Landing Page (`/`), Privacy Architecture Explainer (`/privacy-architecture`), Help & FAQ (`/help`), Legal Pages (`/privacy`, `/terms`) |
| [`PLAN-F-03`](PLAN-F-03.md) | Creator Authentication, Account Recovery & Security Onboarding | Phase 1–2 | Sign In, Register, Email Verification, Forgot/Reset Password, Sanctum CSRF/multi-tab sync, Phase 2 X25519 key setup & backup gate |
| [`PLAN-F-04`](PLAN-F-04.md) | Creator Dashboard, Assessment Hub & Distribution | Phase 1–2 | Dashboard KPIs, URL-synced Assessments Directory, Control Center, Share & QR Distribution, Eligible Participants & CSV Import (strict anonymity separation) |
| [`PLAN-F-05`](PLAN-F-05.md) | Questionnaire & Assessment Builder | Phase 1–3 | Setup Wizard, 14 Question Type Editors, acyclic conditional visibility, weighted scoring, timezone-safe scheduling, Interactive Preview, Publish Checklist, post-publish lock |
| [`PLAN-F-06`](PLAN-F-06.md) | Accountless Participant Flow & Privacy-Preserving Submission | Phase 1–2 | Code entry, Privacy/Consent Gate, unlinkable credential redemption, mobile-first runner, Web Crypto E2EE (fail-closed), idempotent submit, isolated email receipt, all terminal states |
| [`PLAN-F-07`](PLAN-F-07.md) | Templates, Immutable Versioning & Question Bank | Phase 3 | Templates Library, immutable `v1.0`/`v1.1` version pinning, safe JSON import/export, Question Bank CRUD & archive protection |
| [`PLAN-F-08`](PLAN-F-08.md) | Results, Client-Side Decryption, Analytics & Reporting | Phase 2–3 | Recharts results dashboard, in-memory E2EE key unlock & chunked decryption, small-group privacy suppression, historical comparisons, PDF/CSV/XLSX exports |
| [`PLAN-F-09`](PLAN-F-09.md) | Live Assessment Sessions & Voxera Event Mode | Phase 4 | Live Host Control Room, Presentation Mode, multi-session Events Dashboard, Public Event Hub (`/e/:slug`), offline-queued live runner with jittered retry |
| [`PLAN-F-10`](PLAN-F-10.md) | Settings, Key Management, Organization, Frameworks & Platform Admin | Phase 2 & 5 | Profile/sessions, key rotation & recovery, Organization RBAC, non-certification evaluation frameworks, role-gated Platform Admin Console (`/admin/*`) |
| [`PLAN-F-11`](PLAN-F-11.md) | Production Frontend Integration & Release Readiness | Release gate | Local integration verified. Staging, independent security review and deployment verification remain open. |

### 5.1 Global Defensive Frontend Standards

- **Fail-Closed Privacy & E2EE:** Never silently downgrade encrypted assessments to plaintext if `crypto.subtle` or a valid public key is unavailable (`PLAN-F-06.md`), and never persist unwrapped private keys or decrypted responses outside memory (`PLAN-F-08.md`).
- **No Unhandled States:** Every async view uses `PageStateWrapper` (`PLAN-F-01.md`) to handle Loading, Empty, Filtered-Empty, `401`, `403`, `404`, `409`, `422`, `429`, Offline, and `5xx` with explicit user recovery actions.
- **Submission & Edit Resilience:** Use stable `Idempotency-Key` values for submission retries. The builder preserves conflicting edits in memory and offers draft backup and import.

---

## 6. Verification & Quality Standards

- **Lint & Build:** Every frontend change must pass `npm.cmd run lint --prefix client` and `npm.cmd run build --prefix client` with zero errors.
- **Responsive Viewports:** Verify public and workspace screens at `390px` (phone), `768px` (tablet), `1366×768`, `1440×900`, and `1920×1080` without horizontal overflow.
- **Deployment Target:** Root `vercel.json` builds `client/dist` with SPA rewrites for all client-side routes.
