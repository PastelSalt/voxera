# Voxera

**Every voice matters.**

Voxera is a privacy-focused, modular assessment, evaluation, and surveying platform designed so creators can build and manage questionnaires while participants respond without creating accounts—and anonymous responses remain architecturally separated from participant eligibility records.

---

## Tech Stack

- **Frontend:** React 19 + Vite + Material UI (`client/`, hosted on **Vercel**)
- **Backend:** Laravel PHP Modular Monolith + Sanctum (`server/`)
- **Database:** **Neon PostgreSQL** (`pgsql` with `sslmode=require`; SQLite fallback available for quick local bootstrap)
- **Visual Theme:** the Ballot design: ink and blue-violet on white, square-cornered controls, fonts served by the app (`client/src/tokens.js`, `client/src/theme.js`)

---

## Repository Structure

```text
voxera/
├── client/                     # React + Material UI frontend (Vite)
│   ├── public/                 # Static assets (favicon.svg)
│   └── src/
│       ├── components/         # Shells, shared layout (ui.jsx), builder, participant, analytics
│       ├── pages/              # LandingPage, ParticipatePage, LoginPage, RegisterPage, DashboardPage
│       ├── services/           # API client wrapper (api.js)
│       ├── tokens.js           # Colours and their roles
│       └── theme.js            # MUI theme built from the tokens
├── server/                     # Laravel API modular monolith
│   ├── app/
│   │   ├── Enums/              # ParticipationMode, AssessmentStatus
│   │   ├── Http/Controllers/Api/V1/ # Versioned API controllers (HealthController)
│   │   └── Modules/            # Modular domain folders (Auth, Assessments, Participation, etc.)
│   ├── config/                 # Laravel config (database.php, cors.php)
│   └── routes/api.php          # /api/health & /api/v1/* routes
├── docs/
│   ├── audits/                 # Dated audit and requirement reports
│   ├── operations/             # Deployment checklist and runbook
│   ├── security/               # Threat model
│   └── plan/                   # Production plan, frontend and backend plans
├── PROJECT-SPECS.md            # Original project specification & blueprint
├── CODEMAP.md                  # Maintained repository index
├── GUIDE.md                    # Local setup, Neon DB, and Vercel deployment guide
├── INSTRUCTIONS.md             # Repository conventions and privacy-by-design rules
├── LOG.md                      # Chronological development changelog
├── vercel.json                 # Vercel frontend build & SPA rewrite config
└── package.json                # Root frontend convenience scripts
```

---

## Quick Start

To run everything with demo data on Windows, after `composer install` in `server` and `npm ci` in `client`:

```powershell
pwsh -File scripts\start-local.ps1
```

Or start the parts yourself:

See [GUIDE.md](GUIDE.md) for full setup instructions (including Windows PowerShell & Laravel Herd notes).

1. **Frontend:**
   ```bash
   npm run install:client
   npm run dev:client
   ```
2. **Backend:**
   ```bash
   cd server
   php artisan migrate --seed
   php artisan serve
   ```
   See [server/README.md](server/README.md) for the demo accounts, uploads, the queue worker, scheduler and Reverb.
3. **Verify:**
   - Frontend: `http://localhost:5173`
   - API Health: `http://127.0.0.1:8000/api/v1/health`

---

## Documentation Index

- [Project Specification](PROJECT-SPECS.md)
- [Frontend Master Plan (PLAN-F-00)](docs/plan/frontend/PLAN-F-00.md)
- [Backend Master Plan (PLAN-B-00)](docs/plan/backend/PLAN-B-00.md)
- [Production Plan](docs/plan/PLAN-PRODUCTION-00.md)
- [Trust and Builder Plan](docs/plan/PLAN-TRUST-BUILDER-00.md)
- [Product Standards Research](docs/research/PRODUCT-STANDARDS-2026-12-22.md)
- [Requirement Check](docs/audits/REQUIREMENTS-2026-12-22-0901-PHT.md)
- [Audit Re-check](docs/audits/RECHECK-2026-12-22-0922-PHT.md)
- [Threat Model](docs/security/THREAT-MODEL.md)
- [Deployment Checklist](docs/operations/DEPLOYMENT-CHECKLIST.md)
- [Runbook](docs/operations/RUNBOOK.md)
- [Developer Guide](GUIDE.md)
- [Codebase Map](CODEMAP.md)
- [Development Log](LOG.md)
- [Repository Instructions](INSTRUCTIONS.md)
