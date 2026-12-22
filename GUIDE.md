# Voxera Developer Guide

## 1. Prerequisites

- **Node.js** 20+ (with `npm`)
- **PHP** 8.4.1+ (required by `composer.lock`; 8.5 via Laravel Herd on Windows) with `pdo_pgsql`, `pgsql`, `pdo_sqlite`, `openssl`, `curl`, `mbstring`, `sodium`, `intl`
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
3. Open `http://localhost:5173`.
   - `/` — Basic landing page (red–yellow–white rounded MUI theme)
   - `/participate` — Accountless participant code/slug entry scaffold
   - `/login` & `/register` — Creator auth UI scaffolds
   - `/dashboard` — Creator workspace scaffold + live Laravel API health card

### Frontend Validation Commands

```bash
npm run lint:client
npm run build:client
```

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
4. Start the local API server:
   ```bash
   php artisan serve
   ```
   Verify `GET http://127.0.0.1:8000/api/v1/health`.

### Backend Validation Commands

```bash
cd server
php artisan route:list --path=api
php artisan test
vendor/bin/pint --test
```

`php artisan test` uses in-memory SQLite. The tests in `tests/Concurrency` need PostgreSQL and are skipped on SQLite. To run everything against PostgreSQL, set `DB_CONNECTION=pgsql` and the `DB_*` variables to a disposable database whose name ends in `_test`, and leave `DATABASE_URL` empty. The test suite refuses any other server database because it wipes it.

[CI](.github/workflows/ci.yml) runs on every push: the backend on SQLite and PostgreSQL, Pint, `composer audit`, the client lint, crypto tests and build, and Playwright in Chromium and Firefox. `npm audit` is report-only for now.

> **Windows / Laravel Herd Note:** If running `php` inside automated non-interactive agent shells where Herd's `php.ini` (`php_herd-8.5.dll` / `dump-loader.php`) hangs, invoke `php85\php.exe -n` with explicit `-d extension=...` flags and `composer.phar --no-scripts`.

---

## 4. Vercel Hosting Configuration

Root [`vercel.json`](vercel.json) deploys `client/` as a static Vite SPA:
- **Install Command:** `npm ci --prefix client`
- **Build Command:** `npm run build --prefix client`
- **Output Directory:** `client/dist`
- **Environment Variable on Vercel:** Set `VITE_API_BASE_URL` to your deployed Laravel API base URL (e.g., `https://api.voxera.example/api`), and set `FRONTEND_URL` on the Laravel API to your Vercel origin for CORS.
