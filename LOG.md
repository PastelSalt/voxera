# Voxera — Development & Repository Log

> **Repository Scope:** React + Material UI frontend (`/client`), Laravel modular-monolith API (`/server`), Neon PostgreSQL database target, and Vercel hosting configuration.  
> **Project:** *Voxera — Every voice matters.*  
> **Conventions:** All timestamps are recorded in Philippine Standard Time (`UTC+8`). Entries are ordered reverse-chronologically (newest at top).

---

## Changelog Entries

### 2026-12-17 09:30 PHT — Modular Backend E2E Planning Suite (`PLAN-B-01` – `PLAN-B-10`)

* **Category:** Docs
* **Summary:** Created 10 compartmentalized end-to-end backend module plans (`PLAN-B-01.md` through `PLAN-B-10.md`) aligned with Laravel 13, Neon PostgreSQL, Sanctum, and all `PLAN-F-01`–`PLAN-F-10` API contracts. Specified Neon PostgreSQL schemas, strict identity–response separation invariants, REST endpoint matrices, atomic concurrency/idempotency/fail-closed guards, target `server/` file maps, and PHPUnit/`pgsql` test matrices. Updated `PLAN-B-00.md` and `CODEMAP.md`.
* **Affected Paths:**
  * [`docs/plan/backend/PLAN-B-00.md`](docs/plan/backend/PLAN-B-00.md)
  * [`docs/plan/backend/PLAN-B-01.md`](docs/plan/backend/PLAN-B-01.md) through [`docs/plan/backend/PLAN-B-10.md`](docs/plan/backend/PLAN-B-10.md)
  * [`CODEMAP.md`](CODEMAP.md), [`LOG.md`](LOG.md)
* **Validation:** Verified all 11 files (`PLAN-B-00.md`–`PLAN-B-10.md`) exist, are non-empty, and all relative links in `PLAN-B-00.md` resolve cleanly; `PROJECT-SPECS.md` untouched.

### 2026-12-17 09:25 PHT — Modular Frontend E2E Planning Suite (`PLAN-F-01` – `PLAN-F-10`)

* **Category:** Docs
* **Summary:** Created 10 compartmentalized end-to-end frontend module plans (`PLAN-F-01.md` through `PLAN-F-10.md`) covering every public, participant, creator, analytics, live/event, organization, and platform admin screen along with defensive programming guards, full UI state/error matrices, API contracts, target file maps, and E2E verification scenarios. Updated `PLAN-F-00.md` and `CODEMAP.md` to index all 10 modules.
* **Affected Paths:**
  * [`docs/plan/frontend/PLAN-F-00.md`](docs/plan/frontend/PLAN-F-00.md)
  * [`docs/plan/frontend/PLAN-F-01.md`](docs/plan/frontend/PLAN-F-01.md) through [`docs/plan/frontend/PLAN-F-10.md`](docs/plan/frontend/PLAN-F-10.md)
  * [`CODEMAP.md`](CODEMAP.md), [`LOG.md`](LOG.md)
* **Validation:** Verified all 11 files (`PLAN-F-00.md`–`PLAN-F-10.md`) exist, are non-empty, and all relative links in `PLAN-F-00.md` resolve cleanly; `PROJECT-SPECS.md` untouched.

### 2026-12-17 PHT — Initial Codebase, Master Plans, Theme & Landing Page Setup

* **Category:** Chore / Feat / Docs
* **Summary:** Initialized the Voxera repository structure modeled on the previous repository convention (`LOG.md`, `CODEMAP.md`, `INSTRUCTIONS.md`, `GUIDE.md`, `README.md`, `docs/plan/...`, `client/`, `server/`, `vercel.json`). Left [`PROJECT-SPECS.md`](PROJECT-SPECS.md) intact as the original blueprint while updating the active stack to **React 19 + Material UI (Vite)**, **Laravel 13 + Sanctum**, **Neon PostgreSQL**, and **Vercel** hosting.
* **Affected Paths:**
  * **Planning Docs:** [`docs/plan/frontend/PLAN-F-00.md`](docs/plan/frontend/PLAN-F-00.md), [`docs/plan/backend/PLAN-B-00.md`](docs/plan/backend/PLAN-B-00.md)
  * **Root Docs & Configs:** [`package.json`](package.json), [`vercel.json`](vercel.json), [`.gitignore`](.gitignore), [`.env.example`](.env.example), [`INSTRUCTIONS.md`](INSTRUCTIONS.md), [`README.md`](README.md), [`GUIDE.md`](GUIDE.md), [`CODEMAP.md`](CODEMAP.md), [`LOG.md`](LOG.md)
  * **Frontend (`client/`):** [`client/package.json`](client/package.json), [`client/vite.config.js`](client/vite.config.js), [`client/eslint.config.js`](client/eslint.config.js), [`client/index.html`](client/index.html), [`client/public/favicon.svg`](client/public/favicon.svg), [`client/.env.example`](client/.env.example), [`client/src/theme.js`](client/src/theme.js) (red–yellow–white rounded MUI theme), [`client/src/services/api.js`](client/src/services/api.js), [`client/src/components/BrandLogo.jsx`](client/src/components/BrandLogo.jsx), [`client/src/components/PublicNavbar.jsx`](client/src/components/PublicNavbar.jsx), [`client/src/components/CreatorShell.jsx`](client/src/components/CreatorShell.jsx), [`client/src/pages/LandingPage.jsx`](client/src/pages/LandingPage.jsx), [`client/src/pages/ParticipatePage.jsx`](client/src/pages/ParticipatePage.jsx), [`client/src/pages/LoginPage.jsx`](client/src/pages/LoginPage.jsx), [`client/src/pages/RegisterPage.jsx`](client/src/pages/RegisterPage.jsx), [`client/src/pages/DashboardPage.jsx`](client/src/pages/DashboardPage.jsx), [`client/src/pages/NotFoundPage.jsx`](client/src/pages/NotFoundPage.jsx), [`client/src/App.jsx`](client/src/App.jsx), [`client/src/main.jsx`](client/src/main.jsx), [`client/src/index.css`](client/src/index.css)
  * **Backend (`server/`):** Laravel 13 skeleton + `laravel/sanctum` (`v4.5.0`), [`server/bootstrap/app.php`](server/bootstrap/app.php), [`server/config/cors.php`](server/config/cors.php), [`server/config/database.php`](server/config/database.php), [`server/.env.example`](server/.env.example), [`server/app/Enums/ParticipationMode.php`](server/app/Enums/ParticipationMode.php), [`server/app/Enums/AssessmentStatus.php`](server/app/Enums/AssessmentStatus.php), [`server/app/Http/Controllers/Api/V1/HealthController.php`](server/app/Http/Controllers/Api/V1/HealthController.php), [`server/routes/api.php`](server/routes/api.php), [`server/app/Modules/`](server/app/Modules/), [`server/tests/Feature/HealthEndpointTest.php`](server/tests/Feature/HealthEndpointTest.php)
* **Validation:**
  * `npm.cmd run lint --prefix client` passed (`LINT_EXIT=0`, 0 errors/warnings).
  * `npm.cmd run build --prefix client` passed (`BUILD_EXIT=0`, built `client/dist/index.html`, CSS, and JS bundles in `8.62s`; Vite noted a >500 kB chunk-size notice on the initial single bundle).
  * `php artisan route:list --path=api` (via clean PHP 8.5 CLI flags) listed `GET|HEAD api/health` and `GET|HEAD api/v1/health`.
  * `vendor/phpunit/phpunit/phpunit --testdox` (via clean PHP 8.5 CLI flags) passed (`OK (4 tests, 16 assertions)` including both `HealthEndpointTest` cases).
* **Notes:**
  * `server/.env` is configured for immediate local SQLite (`server/database/database.sqlite`) with a commented Neon PostgreSQL block ready to enable when credentials are supplied.
  * Auth, assessment builder, participation submission, and analytics UI/API endpoints remain Phase 1+ implementation milestones tracked in `PLAN-F-00.md` and `PLAN-B-00.md`.
