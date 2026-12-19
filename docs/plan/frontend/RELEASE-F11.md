# Frontend release and rollback

## Environments

Set the Vercel project root to the repository root. The root `vercel.json` installs and builds the client and serves `client/dist`. It supplies SPA rewrites and response headers. Verify deep links and headers on the deployed preview.

The rewrite uses `/` because `cleanUrls` is enabled. See [Vercel's Vite SPA guidance](https://vercel.com/docs/frameworks/frontend/vite).

Set `VITE_API_BASE_URL` to the HTTPS API base ending in `/api`. Configure the backend CORS allowlist for each approved frontend origin and allow Authorization, Content-Type, Idempotency-Key and If-None-Match headers. The API must accept bearer tokens and expose ETag and X-Request-ID to cross-origin clients. Use distinct staging and production databases.

Optional Reverb settings are `VITE_REVERB_APP_KEY`, `VITE_REVERB_HOST`, `VITE_REVERB_PORT` and `VITE_REVERB_SCHEME`. These are public connection settings. Use HTTPS and WSS in hosted environments. Polling continues when the socket is unavailable. Keep Reverb secrets on the server.

Hosted E2EE is disabled by default. Set `VITE_E2EE_ENABLED=true` only after independent review of the [protocol](PROTOCOL-F11.md) and browser interoperability tests. Identified participation remains unavailable in the frontend until the backend provides an agreed identity contract.

## Verification

From `client`, run `npm ci`, `npm run lint`, `npm run test:crypto`, `npm run build` and `npm run test:e2e`. Browser tests require PHP with the Laravel dependencies and SQLite extension, plus Playwright Chromium and Firefox. Install browsers with `npx playwright install chromium firefox`. The Chromium project uses the full Chromium channel.

The E2E runner creates a separate temporary SQLite database, migrates and seeds it, and starts isolated API, Reverb and Vite servers on ports 18765, 18766 and 15173. It refuses to reuse the API and Vite servers. Temporary databases remain in the OS temporary directory for diagnosis and may be removed after the run. Tests use development-only seeded accounts.

Before release, repeat critical journeys against disposable PostgreSQL staging and verify actual mail, report workers, Reverb disconnect and reconnect, browser encryption, accessibility and responsive layouts. Confirm the [backend release gates](../backend/PLAN-B-11.md). Review browser security headers and establish performance budgets with the release owner.

## Authentication and privacy

Sanctum bearer tokens are stored in sessionStorage for reloads and in memory while the tab is open. Same-origin scripts can read them, so XSS prevention and dependency review are important. Cross-tab sign-in uses BroadcastChannel and logout also has a storage-event fallback. An offline logout clears the browser session, while server revocation may require session management once connectivity returns.

Participant answers, submission tokens, decrypted responses and unlocked private keys stay in memory. Reloading a participant page loses answers and the submission token. A non-secret idempotency key survives a tab reload to prevent duplicate acceptance. An ambiguous encrypted submission after reload may require support to resolve its reference. Invitation redemption is single-use.

## Rollback

The frontend release owner should promote the previous known-good Vercel deployment if critical journeys fail. Check API contract compatibility before rollback. Coordinate any server rollback with the backend owner using the backend runbook. Do not roll back database migrations solely to restore the frontend. Verify login, participation and privacy suppression after rollback.
