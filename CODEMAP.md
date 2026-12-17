# Voxera Codebase Map

> Maintained index of the current implemented codebase. For planned modules and roadmap milestones, see [`docs/plan/frontend/PLAN-F-00.md`](docs/plan/frontend/PLAN-F-00.md) and [`docs/plan/backend/PLAN-B-00.md`](docs/plan/backend/PLAN-B-00.md).

## Repository Layout

```text
voxera/
├── client/                                 # React + Material UI frontend (Vite, deployed on Vercel)
│   ├── public/
│   │   └── favicon.svg                     # Rounded red-yellow Voxera monogram icon
│   ├── src/
│   │   ├── components/
│   │   │   ├── BrandLogo.jsx               # Rounded red-yellow Voxera logo badge + wordmark
│   │   │   ├── CreatorShell.jsx            # Creator workspace sidebar/drawer + header shell
│   │   │   └── PublicNavbar.jsx            # Sticky landing navbar + mobile drawer
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx           # Creator workspace scaffold + live API health card
│   │   │   ├── LandingPage.jsx             # Red-yellow-white rounded landing page
│   │   │   ├── LoginPage.jsx               # Creator login scaffold
│   │   │   ├── NotFoundPage.jsx            # 404 fallback view
│   │   │   ├── ParticipatePage.jsx         # Accountless participation code/slug entry scaffold
│   │   │   └── RegisterPage.jsx            # Creator registration scaffold
│   │   ├── services/
│   │   │   └── api.js                      # Fetch wrapper + fetchApiHealth()
│   │   ├── App.jsx                         # BrowserRouter route definitions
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
