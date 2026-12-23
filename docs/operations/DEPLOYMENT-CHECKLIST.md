# Before real use

<https://voxera-survey.vercel.app> is deployed (2026-12-23) and public, but **not ready for real use**: no email is sent and files do not last. `server/Dockerfile` has been built and run by Vercel; `render.yaml` has not been tried.

## Decisions for the owner

- [x] Approve the privacy notice, terms and help text (owner, 2026-12-22).
- [ ] Approve the sections added after that: "What we cannot promise" (privacy notice), "Limits of the service" (terms) and the two new help answers.
- [ ] Have them reviewed legally.
- [ ] Set the operator contact: `VITE_OPERATOR_CONTACT=Moeko Works (https://moekoworks.vercel.app/contact)`.
- [x] Choose the hosts: Neon and Vercel (owner, 2026-12-22). See below.
- [ ] Check the Vercel plan: Hobby is for non-commercial use only.
- [ ] Choose the email provider and object storage, and accept the cost of all of them.
- [ ] Commission an independent security review.

## Neon and Vercel

- [x] Neon project `voxera`, Singapore.
- [x] Vercel project `voxera`: client and API as two services (`vercel.json`).
- [x] Connect the database and create the tables (owner, 2026-12-23): `scripts\connect-database.ps1`. Run it again for later migrations.
- [ ] Connect the GitHub repository to Vercel, if pushes to `main` should deploy.
- **Scheduled maintenance:** every 15 minutes on Hobby, up to 15 minutes late. Scheduled openings, closings and live timers wait for it.
- **Email verification:** off (`VOXERA_REQUIRE_EMAIL_VERIFICATION=false`, owner, 2026-12-23). Switch it on once email works. Until then an account may hold an address that is not its owner's, and a forgotten password cannot be reset.
- **Queue:** `QUEUE_CONNECTION=sync`, so exports and receipts run inside the request. A worker needs Vercel Daemons.
- **Live updates:** Reverb is not deployed. The client polls every 15 seconds.
- **Uploads:** a Vercel Function takes 4.5 MB per request and the app allows 10 MB files. Upload straight to storage, or lower the limit.
- **Files:** the container's disk does not last. Uploads and reports need an S3-compatible bucket (`VOXERA_DISK=s3`). Vercel Blob is not S3-compatible.

## Accounts and services

- [ ] Neon: separate staging and production branches. Pooled string for `DATABASE_URL`, direct string for `MIGRATION_DATABASE_URL`.
- [ ] Private S3-compatible bucket, not publicly readable.
- [ ] Email provider with SPF, DKIM and DMARC on the sending domain. It is for account verification, password resets and receipts; invitations go from the creator's own email.
- [ ] Error tracking and an uptime check on `/api/v1/health?deep=1`.

## Configuration

- [ ] `APP_ENV=production`, `APP_DEBUG=false`, HTTPS only.
- [ ] A new `APP_KEY`, kept in the host's secret store and backed up apart from the database. Losing it breaks stored receipt addresses and queued jobs.
- [ ] `FRONTEND_URL` is the exact client origin. No localhost addresses are allowed in production.
- [ ] `TRUSTED_PROXIES` set, so rate limits see the visitor and not the load balancer.
- [ ] `VOXERA_DISK=s3` when more than one service or instance runs.
- [ ] Vercel: `VITE_API_BASE_URL` for production and preview (the build fails without it), plus the `VITE_REVERB_*` values.
- [ ] Add the WebSocket origin to the Content-Security-Policy if it is not covered by `https: wss:`.
- [ ] Host access logs off or short-lived (see the threat model).

## Check on staging

- [ ] Migrations run from the deploy step.
- [ ] Register, verify, reset a password and request a receipt with real mail.
- [ ] Publish, answer, close, export and download.
- [ ] Upload a 10 MB file on a slow connection.
- [ ] Live session with WebSockets, then with Reverb stopped.
- [ ] Deep links and security headers on the client.
- [ ] A forced error raises an alert, and so does a stopped worker.
- [ ] Restore a backup into an empty environment and record how long it takes.
