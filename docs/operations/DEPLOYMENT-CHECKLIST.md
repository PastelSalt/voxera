# Before the first deployment

Nothing is deployed. `server/Dockerfile` and `render.yaml` have **not been built or run**: this laptop has no Docker. Expect to correct them on the first attempt.

## Decisions for the owner

- [ ] Approve the privacy notice, terms and help text, and have them reviewed legally.
- [ ] Choose the operator contact (`VITE_OPERATOR_CONTACT`).
- [ ] Choose the hosts, email provider and object storage, and accept their cost.
- [ ] Commission an independent security review.

## Accounts and services

- [ ] Neon: separate staging and production branches. Pooled string for `DATABASE_URL`, direct string for `MIGRATION_DATABASE_URL`.
- [ ] Private S3-compatible bucket, not publicly readable.
- [ ] Email provider with SPF, DKIM and DMARC on the sending domain.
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
