# Voxera Developer Guide

## 1. Prerequisites

- **Node.js** 24 (with `npm`)
- **PHP** 8.4.1+ (required by `composer.lock`; 8.5 via Laravel Herd on Windows) with `pdo_pgsql`, `pgsql`, `pdo_sqlite`, `openssl`, `curl`, `mbstring`, `sodium`, `intl`, `gd`, `exif`, `zip`
- **Composer** 2.x
- **Neon PostgreSQL** account/database (optional for initial local boot; SQLite fallback is preconfigured)

---

## 2. Frontend Setup (`client/`)

1. Copy environment variables:
   ```bash
   cp client/.env.example client/.env
   ```
2. Install dependencies and start the Vite dev server:
   ```bash
   npm run install:client
   npm run dev:client
   ```
   *(On Windows PowerShell with script execution restricted, use `npm.cmd` instead of `npm`.)*
3. Open `http://localhost:5173`. Vite forwards `/api` to the API on port 8000, so no client settings are needed locally. The sample survey at `/demo` works without the API.

### Frontend Validation Commands

```bash
npm run lint:client
npm run build:client
```

In `client/`: `npm run check:bundle` (first-load script budget, after a build), `npm run test:unit`, `npm run screenshots` (layout checks and images of every screen; start the local app first), and `npm run test:e2e` (browser journeys and accessibility scan against a temporary database; needs `php` on `PATH`). `E2E_WEBKIT=1` adds Safari's engine after `npx playwright install webkit`.

---

## 3. Backend Setup (`server/` — Laravel + Neon PostgreSQL)

1. Install PHP dependencies (if freshly cloned):
   ```bash
   cd server
   composer install
   ```
2. Configure environment:
   ```bash
   cp server/.env.example server/.env
   php artisan key:generate
   ```
3. **Database Options:**
   - **Quick Local SQLite (default template in `server/.env`):** Ensure `server/database/database.sqlite` exists and run `php artisan migrate`.
   - **Neon PostgreSQL:** In `server/.env`, set `DB_CONNECTION=pgsql` and fill in your Neon host, database, username, password, and `DB_SSLMODE=require` (or set `DATABASE_URL`). Then run `php artisan migrate`.
4. Start the local API server, plus the queue worker, scheduler and Reverb when needed. See [server/README.md](server/README.md#running-it).
   Verify `GET http://127.0.0.1:8000/api/v1/health`.

### Backend Validation Commands

```bash
cd server
php artisan route:list --path=api
php artisan test
vendor/bin/pint --test
```

`php artisan test` uses in-memory SQLite. The tests in `tests/Concurrency` need PostgreSQL and are skipped on SQLite. To run everything against PostgreSQL, set `DB_CONNECTION=pgsql` and the `DB_*` variables to a disposable database whose name ends in `_test`, and leave `DATABASE_URL` empty. The test suite refuses any other server database because it wipes it.

[CI](.github/workflows/ci.yml) runs on every push: the backend on SQLite and PostgreSQL, Pint, `composer audit`, the client lint, unit tests, build and bundle budget, `npm audit`, and Playwright in Chromium and Firefox.

> **Windows / Laravel Herd Note:** If running `php` inside automated non-interactive agent shells where Herd's `php.ini` (`php_herd-8.5.dll` / `dump-loader.php`) hangs, invoke `php85\php.exe -n` with explicit `-d extension=...` flags and `composer.phar --no-scripts`.

---

## 4. Vercel Hosting Configuration

Root [`vercel.json`](vercel.json) deploys two services to one project, in Singapore:
- **`client/`:** the Vite single-page app.
- **`server/`:** the API, built from [`server/Dockerfile`](server/Dockerfile). Requests to `/api/` go to it, on the same origin as the client.
- **Schedule:** `php artisan voxera:maintain` every 15 minutes.

Variables on Vercel: `VITE_API_BASE_URL=/api` (the build fails without it), `PORT=8080`, `APP_URL` and `FRONTEND_URL` set to the site's address, and the Laravel settings. Set `VITE_OPERATOR_CONTACT` for the privacy and terms pages. `VOXERA_REQUIRE_EMAIL_VERIFICATION=false` lets accounts work without email.

To connect the database, run `pwsh -File scripts\connect-database.ps1`, then `vercel deploy --prod`. A push to GitHub does not deploy. What still does not work is listed in the [deployment checklist](docs/operations/DEPLOYMENT-CHECKLIST.md).
