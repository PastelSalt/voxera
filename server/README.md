# Voxera API

Laravel 13 API for creator accounts, assessments, anonymous participation, templates, results, live sessions and governance. The database target is PostgreSQL, including Neon.

## Local setup

Run these commands from the repository root.

    Set-Location server
    composer install
    if (!(Test-Path .env)) { Copy-Item .env.example .env; php artisan key:generate }

Copy the example only when .env does not already exist. Generate an application key only for a new environment. Existing encrypted data, credentials and queued receipts depend on that key.

Create a local PostgreSQL database named voxera and set the local credentials in .env. PHP needs pdo_pgsql. An existing .env may still select SQLite, so check DB_CONNECTION before migrating. For Neon, set DATABASE_URL to the connection string from the Neon console and DB_SSLMODE=require. Keep credentials in the untracked .env.

Configure the Reverb variables from .env.example with a unique app ID, key and secret. Set BROADCAST_CONNECTION=reverb. Set REVERB_ALLOWED_ORIGINS to the permitted browser hostnames. For local email testing, MAIL_MAILER=log writes verification links to the local Laravel log. Configure a real mail transport before deploying.

    php artisan config:clear
    php artisan migrate
    php artisan serve

The API defaults to http://127.0.0.1:8000. Herd can also serve the server directory through its linked site. Set APP_URL and FRONTEND_URL to the actual API and client origins.

Run the queue worker, scheduler and Reverb in separate terminals when using receipts, exports and live broadcasts.

    php artisan queue:work --queue=default,exports
    php artisan schedule:work
    php artisan reverb:start

The checked-in PHP tests use in-memory SQLite. Run them with php artisan test. PostgreSQL migrations and concurrent submissions should also be tested against a disposable PostgreSQL database before deployment.

## Development fixtures and smoke tests

Run php artisan db:seed to add repeatable demo data to a local SQLite or PostgreSQL database. The demo seeder rejects remote database hosts and non-development environments. The local accounts are creator@demo.voxera.test and admin@demo.voxera.test, both with password VoxeraDemo123!. These credentials are for development only.

The fixtures include a published feedback assessment with six anonymous responses, a draft, a live poll with code DEMR23, an organization, a template and a question-bank item.

With the API running locally, use PowerShell to run the HTTP smoke test from the server directory.

    .\scripts\smoke-local.ps1 -BaseUrl http://127.0.0.1:8000

The smoke test logs in and out of both demo accounts and creates corresponding audit entries. It only accepts a loopback address.

## API usage

All application routes are under /api/v1. Run php artisan route:list --path=api for the full inventory.

- Register or log in under /auth. Send the returned token as a Bearer token for creator routes. Verify the email before creating assessments.
- Create a draft with /assessments, update its configuration using its current version, replace its sections with PUT /assessments/{id}/sections, then publish.
- Public assessment submissions use POST /public/assessments/{slug}/submit with a UUID Idempotency-Key header and an answers object keyed by question ID. Restricted participation first exchanges an invitation code at /verify for a short-lived submission token.
- Encrypted submissions use an encrypted_payload envelope containing base64 ciphertext, IV, authentication tag, ephemeral public key and key version. The server checks the envelope structure and cannot decrypt it. The client must implement and validate the encryption protocol.
- Results and exports are creator-restricted. Anonymous results are suppressed below the configured group size. Encrypted assessments require client-side decryption and export.
- Live hosts subscribe to the private live-session.{id} channel through /api/broadcasting/auth. The state endpoint supports ETag polling as a fallback.
- Organization membership grants scoped access to shared templates. Platform administration requires a user with the platform_admin role, assigned through a trusted administrative process.

The frontend prototype still uses browser-local services for most workflows. API integration and browser-side encryption remain separate work. File uploads are limited to unencrypted assessments and supported PDF or image types. Image uploads are re-encoded through GD to strip metadata.
