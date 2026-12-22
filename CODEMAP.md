# Voxera Codebase Map

> Maintained index of the current implemented codebase. For planned modules and roadmap milestones, see [`docs/plan/frontend/PLAN-F-00.md`](docs/plan/frontend/PLAN-F-00.md) and [`docs/plan/backend/PLAN-B-00.md`](docs/plan/backend/PLAN-B-00.md).

## F11 frontend integration

- [API client](client/src/services/api.js) and [auth context](client/src/context/AuthContext.jsx) manage bearer sessions.
- [Resource hook](client/src/hooks/useResource.js) loads API data. [Live state](client/src/hooks/useLiveState.js) combines private Reverb subscriptions with ETag polling.
- [Crypto service](client/src/services/cryptoService.js) implements the proposed client protocol and encrypted backups. See the [protocol](docs/plan/frontend/PROTOCOL-F11.md) and [release runbook](docs/plan/frontend/RELEASE-F11.md).
- [Browser journeys](client/tests/journeys.spec.js) and [isolated API runner](client/scripts/e2e-api.mjs) exercise seeded local integration.

## Repository Layout

### Backend API

- [API routes](server/routes/api.php) expose authentication, settings, assessments, participation, templates, results, live sessions and governance under /api/v1.
- [Assessment services](server/app/Modules/Assessments/Services) handle question validation, template access, scoring, privacy suppression and organization safeguards.
- [Jobs](server/app/Jobs) deliver receipts, generate private reports and coalesce live broadcasts. [Scheduled maintenance](server/app/Console/Commands/MaintainVoxera.php) handles timers and expiry.
- [Migrations](server/database/migrations) define the PostgreSQL-compatible schema. [Backend setup](server/README.md) covers local PostgreSQL, Neon, Reverb and workers.
- [Feature tests](server/tests/Feature) exercise the API with SQLite. [Concurrency tests](server/tests/Concurrency) run real parallel requests and need PostgreSQL.
- [CI](.github/workflows/ci.yml) checks the backend on SQLite and PostgreSQL, the client, and the browser journeys on every push.
- [Demo seeder](server/database/seeders/DemoDataSeeder.php) supplies local fixtures, and [the HTTP smoke script](server/scripts/smoke-local.ps1) checks the seeded API.
- [Backend audits](docs/audits) record dated test results and limitations.
- Production release work is tracked in [PLAN-F-11](docs/plan/frontend/PLAN-F-11.md) and [PLAN-B-11](docs/plan/backend/PLAN-B-11.md).

### Frontend Modules Added

- Assessment management uses `client/src/services/assessmentService.js` for browser-local demo data and CSV-safe cell helpers.
- `AssessmentsPage`, `AssessmentControlPage`, `AssessmentSharePage`, and `AssessmentParticipantsPage` implement URL filters, capacity views, QR distribution, and roster import preview.
- Shared assessment UI includes capacity meters and privacy/status badges. Creator Dashboard now shows assessment KPIs and quick actions.
- QR output is generated in-browser with the `qrcode` package and supports SVG/PNG download.
- `builderService.js` stores crash-recoverable assessment drafts in guarded local storage; builder/new/preview routes provide the question type catalog, scheduling fields, structural lock, publish checklist and desktop/mobile preview.
- Accountless participation uses `publicAssessmentService.js` and participant intro/verify/take/review/done routes. Draft answers and idempotency references are tab-scoped; privacy disclosures and terminal state cards are shared components.
- `QuestionRenderer.jsx` renders the shared 14-type question catalog across the participant runner; local choice/scale/ranking/file controls support dry-run answers.
- Template management uses `templateService.js` with local versioned snapshots and schema-tagged JSON import/export; `TemplatesPage`, `TemplateDetailPage`, `TemplateEditorPage`, and `QuestionBankPage` expose reusable content routes.
- Results pages provide an anonymous small-group suppression gate, accessible simple distribution chart/table, formula-safe CSV summary export, and prototype report/compare routes.
- Live/event prototype routes cover session console/control/presentation, event directory/control/public hub, and code-based participant join with tab-safe offline queue placeholder.
- Account/settings and org/framework/admin prototypes are implemented in `SettingsPage`, `OrganizationPage`, `FrameworksPage`, and role-guarded `AdminPage` routes; admin screens avoid response and participant detail.

```text
voxera/
├── client/                                 # React + Material UI frontend (Vite, deployed on Vercel)
│   ├── public/
│   │   └── favicon.svg                     # Rounded red-yellow Voxera monogram icon
│   ├── src/
│   │   ├── components/
│   │   │   ├── GuestOnlyRoute.jsx            # Redirects authenticated visitors from auth forms
│   │   │   ├── ProtectedRoute.jsx             # Auth bootstrap, verification and role route guard
│   │   │   ├── BrandLogo.jsx               # Rounded red-yellow Voxera logo badge + wordmark
│   │   │   ├── CreatorShell.jsx            # Creator workspace sidebar/drawer + header shell
│   │   │   ├── ConfirmActionDialog.jsx      # Async confirmation with optional typed phrase
│   │   │   ├── CopyableField.jsx            # Read-only copy-to-clipboard field
│   │   │   ├── ErrorBoundary.jsx            # Root crash fallback without stack details
│   │   │   ├── MinimalParticipantShell.jsx  # Focused participant page shell
│   │   │   ├── OfflineBanner.jsx             # Browser connectivity notice
│   │   │   ├── PageStateWrapper.jsx          # Loading, empty, filtered-empty and error states
│   │   │   ├── PublicContentPage.jsx           # Shared public informational reading layout
│   │   │   ├── PublicFooter.jsx                # Shared public page links and brand footer
│   │   │   ├── PublicLayout.jsx                # Public navbar/content/footer shell
│   │   │   ├── SessionExpiredModal.jsx        # 401 sign-in recovery using sanitized return path
│   │   │   └── PublicNavbar.jsx            # Sticky landing navbar + mobile drawer
│   │   ├── pages/
│   │   │   ├── ForbiddenPage.jsx             # Role-neutral 403 view
│   │   │   └── MaintenancePage.jsx           # Retryable 503 view
│   │   ├── providers/
│   │   │   ├── ToastContext.js               # Toast context
│   │   │   ├── ToastProvider.jsx             # Deduplicated, capped accessible notifications
│   │   │   └── useToast.js                   # Toast hook
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx           # Creator workspace scaffold + live API health card
│   │   │   ├── ForgotPasswordPage.jsx       # Enumeration-safe password reset request
│   │   │   ├── ForbiddenPage.jsx            # Role-neutral 403 view
│   │   │   ├── HelpPage.jsx                 # Searchable participant and creator FAQ
│   │   │   ├── LandingPage.jsx              # Landing with quick join, use cases and FAQ
│   │   │   ├── LoginPage.jsx                # Creator login scaffold
│   │   │   ├── MaintenancePage.jsx          # Retryable 503 view
│   │   │   ├── NotFoundPage.jsx             # 404 fallback view
│   │   │   ├── ParticipatePage.jsx          # Accountless participation code/slug entry scaffold
│   │   │   ├── PrivacyArchitecturePage.jsx  # Data separation, safeguards and limitations
│   │   │   ├── PrivacyPolicyPage.jsx        # Prototype privacy notice
│   │   │   ├── ResetPasswordPage.jsx         # Token-based password reset
│   │   │   ├── RegisterPage.jsx             # Creator registration scaffold
│   │   │   ├── SecurityOnboardingPage.jsx   # Local key generation and recovery gate prototype
│   │   │   └── TermsPage.jsx                # Use terms and framework disclaimer
│   │   ├── context/
│   │   │   ├── AuthContext.jsx                # Session bootstrap, auth actions and tab sync
│   │   │   ├── authContextValue.js            # Shared auth context
│   │   │   └── useAuth.js                     # Auth context hook
│   │   ├── services/
│   │   │   ├── api.js                      # Timed fetch wrapper, ApiError, one 419 retry + health check
│   │   │   └── authService.js              # /api/v1/auth/* client contract methods
│   │   ├── services/
│   │   │   └── api.js                      # Timed fetch wrapper, ApiError, one 419 retry + health check
│   │   ├── utils/
│   │   │   ├── safeStorage.js                # Guarded local/session storage helpers
│   │   │   └── sanitizeRedirect.js           # Same-origin redirect allowlist
│   │   ├── App.jsx                         # Router, root boundary, global providers and fallback routes
│   │   ├── index.css                       # Global base styles
│   │   ├── main.jsx                        # React entry + ThemeProvider + CssBaseline
│   │   └── theme.js                        # MUI red-yellow-white rounded theme configuration
│   ├── .env.example                        # Client env template (VITE_API_BASE_URL)
│   ├── eslint.config.js                    # ESLint flat config (React Hooks + Refresh)
│   ├── index.html                          # Vite HTML shell
│   ├── package.json                        # Client dependencies & scripts
│   └── vite.config.js                      # Vite config + /api proxy to :8000
│
├── server/                                 # Laravel modular-monolith API + Neon PostgreSQL config
│   ├── app/
│   │   ├── Enums/
│   │   │   ├── AssessmentStatus.php        # draft, scheduled, published, closed, archived
│   │   │   └── ParticipationMode.php       # identified, anonymous_visible_membership, fully_anonymous
│   │   ├── Http/Controllers/Api/V1/
│   │   │   └── HealthController.php        # GET /api/health and /api/v1/health
│   │   └── Modules/                        # Domain module folders (Auth, Assessments, Participation, Responses, Templates, Analytics, Events)
│   ├── bootstrap/app.php                   # Routing registration (web, api, /up)
│   ├── config/
│   │   ├── cors.php                        # CORS policy allowing FRONTEND_URL & localhost:5173
│   │   └── database.php                    # PostgreSQL (Neon sslmode=require) & SQLite config
│   ├── routes/api.php                      # API routes (/api/health, /api/v1/health)
│   ├── tests/Feature/
│   │   └── HealthEndpointTest.php          # Feature tests for health endpoints
│   └── .env.example                        # Neon PostgreSQL + app env template
│
├── docs/
│   └── plan/
│       ├── frontend/
│       │   ├── PLAN-F-00.md                # Frontend Master Plan & module index
│       │   ├── PLAN-F-01.md                # Shared foundation, shells & global defensive UI
│       │   ├── PLAN-F-02.md                # Public landing, privacy architecture & help pages
│       │   ├── PLAN-F-03.md                # Creator auth, recovery & security onboarding
│       │   ├── PLAN-F-04.md                # Creator dashboard, assessment hub & distribution
│       │   ├── PLAN-F-05.md                # Questionnaire & assessment builder
│       │   ├── PLAN-F-06.md                # Accountless participant flow & E2EE submission
│       │   ├── PLAN-F-07.md                # Templates, immutable versioning & question bank
│       │   ├── PLAN-F-08.md                # Results, client decryption, analytics & exports
│       │   ├── PLAN-F-09.md                # Live assessment sessions & Voxera Event Mode
│       │   └── PLAN-F-10.md                # Settings, keys, organization, frameworks & admin
│       └── backend/
│           ├── PLAN-B-00.md                # Backend Master Plan & module index
│           ├── PLAN-B-01.md                # Core Laravel foundation, Neon DB & error envelope
│           ├── PLAN-B-02.md                # Auth, Sanctum sessions/tokens, recovery & RBAC
│           ├── PLAN-B-03.md                # Assessment lifecycle, scheduling & capacity config
│           ├── PLAN-B-04.md                # Builder schema, 14 question types & DAG validator
│           ├── PLAN-B-05.md                # Eligibility, visible membership & unlinkable tokens
│           ├── PLAN-B-06.md                # Submission, atomic capacity, E2EE & isolated receipts
│           ├── PLAN-B-07.md                # Templates & immutable version snapshot engine
│           ├── PLAN-B-08.md                # Scoring, analytics, small-group guard & exports
│           ├── PLAN-B-09.md                # Live sessions, Event Mode & coalesced broadcasting
│           └── PLAN-B-10.md                # Organizations, frameworks, platform admin & audit logs
│
├── .env.example                            # Root environment reference
├── .gitignore                              # Combined Node/Vite + Laravel ignore rules
├── CODEMAP.md                              # This file — current codebase index
├── GUIDE.md                                # Developer setup, Neon DB & Vercel guide
├── INSTRUCTIONS.md                         # Repo conventions and privacy-by-design rules
├── LOG.md                                  # Chronological development log (UTC+8)
├── PROJECT-SPECS.md                        # Original product specification & technical blueprint
├── README.md                               # Project overview & quickstart
├── package.json                            # Root frontend convenience scripts
└── vercel.json                             # Vercel deployment build & SPA rewrite config
```

## Module Responsibilities

### Client (`client/`)
- **`theme.js`** — Red (`#D32F2F`), warm yellow (`#F5B700`), and white (`#FFFDF9` / `#FFFFFF`) MUI theme with rounded geometry (`borderRadius: 16` base, `24px` cards, `999px` pill buttons/chips).
- **`LandingPage.jsx`** — Basic public landing page introducing Voxera's accountless participation, architectural anonymity, three privacy modes, and three-step workflow.
- **`DashboardPage.jsx`** — Uses `CreatorShell` and calls `fetchApiHealth()` (`GET /api/v1/health`) to verify live React ↔ Laravel connectivity.
- **`ParticipatePage.jsx`**, **`LoginPage.jsx`**, **`RegisterPage.jsx`** — Phase 0 UI route scaffolds ready for Phase 1 API wiring.

### Server (`server/`)
- **`HealthController.php`** & **`routes/api.php`** — Exposes `/api/health` and `/api/v1/health` returning `{ status, service, version, database, timestamp }`.
- **`Enums/`** — Defines canonical `ParticipationMode` and `AssessmentStatus` backed enums aligned with `PROJECT-SPECS.md`.
- **`Modules/`** — Pre-structured modular-monolith directories ready for Phase 1+ domain services, models, and controllers.

## Current Data Flows

1. **Health Check:** `DashboardPage.jsx` → `fetchApiHealth()` (`services/api.js`) → Vite `/api` proxy (dev) or `VITE_API_BASE_URL` (prod) → `GET /api/v1/health` (`HealthController`) → JSON status response.
