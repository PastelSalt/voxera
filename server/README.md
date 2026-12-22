# Voxera API

Laravel 13 API for creator accounts, assessments, anonymous participation, templates, results, live sessions and governance. PostgreSQL is the database target (Neon when hosted). SQLite works for a quick local start.

## Local setup

PHP 8.4.1 or newer with `pdo_pgsql`, `gd`, `exif`, `zip`, `intl` and `mbstring`. From the repository root, in PowerShell:

```powershell
Set-Location server
composer install
if (!(Test-Path .env)) { Copy-Item .env.example .env; php artisan key:generate }
php artisan migrate
```

Copy the example only when `.env` does not exist, and generate a key only for a new environment: stored receipt addresses and queued mail depend on it. Check `DB_CONNECTION` before migrating, because an older `.env` may select SQLite. For Neon, set `DATABASE_URL` and keep `DB_SSLMODE=require`.

## Running it

The API, from `server\public`. The two settings allow 10 MB uploads, which the stock PHP limit of 2 MB refuses:

```powershell
php -d upload_max_filesize=11M -d post_max_size=12M -S 127.0.0.1:8000 ..\vendor\laravel\framework\src\Illuminate\Foundation\resources\server.php
```

`php artisan serve` also works when uploads over 2 MB are not needed. In three more terminals, from `server`:

```powershell
php artisan queue:work --queue=default,exports
php artisan schedule:work
php artisan reverb:start
```

| Process | Without it |
|---|---|
| Queue worker | No account or receipt mail, no exports, no live pushes |
| Scheduler | Assessments do not open or close on time, and expired data stays |
| Reverb | Live screens poll every few seconds instead |

With `MAIL_MAILER=log`, mail links are written to `storage/logs/laravel.log`.

## Settings

| Variable | Purpose |
|---|---|
| `FRONTEND_URL` | Client origin, used for CORS and mail links |
| `TRUSTED_PROXIES` | Load balancer addresses (`*` on managed hosts), so limits see the visitor |
| `VOXERA_DISK` | `local`, or `s3` with the `AWS_*` variables when the API cannot rely on its own disk |
| `VOXERA_ATTACHMENT_QUOTA_MB` | Total uploads allowed per assessment (500) |
| `REVERB_*` | App ID, key, secret and allowed origins for live updates |

## Tests

```powershell
php artisan test
```

```powershell
vendor\bin\pint --test
```

Tests use in-memory SQLite. The concurrency tests need PostgreSQL and are skipped on SQLite. To run everything on PostgreSQL, set `DB_CONNECTION=pgsql` and the `DB_*` variables to a disposable database whose name ends in `_test`, with `DATABASE_URL` empty. Any other server database is refused, because the tests wipe it. `VOXERA_TEST_S3_ENDPOINT` points the file tests at an S3 stand-in.

## Demo data

```powershell
php artisan db:seed
```

Local databases only. Accounts `creator@demo.voxera.test` and `admin@demo.voxera.test`, password `VoxeraDemo123!`. Fixtures, all made up:

- **Course Review**, closed, with 14 responses and written answers, and an earlier run of it to compare against.
- **Workplace Pulse**, closed, and **Open Day Survey**, open. With the course review they use every question type.
- An open and a closed feedback assessment with six responses each, a draft with three invitations, and a live poll with code `DEMR23`.
- An organisation with two members, templates, question-bank items, a framework, a CSV report, and a moderation record.

The seeder only adds what is missing, so it can be run again after updating.

With the API on port 8000, `.\scripts\smoke-local.ps1 -BaseUrl http://127.0.0.1:8000` checks it over HTTP.

## API notes

All application routes are under `/api/v1`; `php artisan route:list --path=api` lists them.

- `POST /auth/register` answers 202 with no token, the same way for a new and a taken address. Verify the email, then sign in. Creator routes take the token as a Bearer token.
- Create a draft with `/assessments`, update it using its current `version`, replace its sections with `PUT /assessments/{id}/sections`, then publish.
- `POST /public/assessments/{slug}/submit` takes a UUID `Idempotency-Key` header and `answers` keyed by question ID. Invited participation first exchanges a code at `/verify` for a short-lived token, which uploads also need.
- Publishing needs `controller_name`, `controller_contact`, `retention_days`, `consent_notice` and at least one question.
- Anonymous results are released after answering ends and above the minimum group size (3 or more, default 5). Written answers and uploads also wait for `comment_min_group_size` (3 or more, default 10).
- A question with `config_json.opt_out` (`dont_know` or `prefer_not`) accepts `__opt_out__` as its answer.
- `GET /organizations`, `GET /reports` and `GET /assessments?execution_mode=` back the client's pickers.
- `GET /health?deep=1` also checks the database.
- End-to-end encryption is built and switched off until an independent review. Encrypted assessments are decrypted and exported in the browser.

See [the threat model](../docs/security/THREAT-MODEL.md) for what anonymity does and does not cover, and [the deployment checklist](../docs/operations/DEPLOYMENT-CHECKLIST.md) before hosting it.
