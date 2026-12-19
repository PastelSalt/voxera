# F11 frontend audit

**Recorded** — 2026-12-19 18:51 PHT (UTC+8)

**Outcome** — Local integration verified. Production release remains blocked pending the gates below.

## Implemented

- Sanctum bearer sessions, cross-tab synchronization, account recovery and explicit offline handling.
- API-backed assessment lifecycle, versioned builder, question bank, templates, participation, invitation verification, uploads, receipts and idempotent retry.
- Privacy-aware results, report jobs and downloads, comparison, settings, organization, frameworks and administrative screens.
- Private Reverb subscriptions with ETag polling and bounded backoff.
- Client-side encrypted responses, passphrase-protected backups and historical key recovery. Hosted encryption is disabled by default pending independent review.
- Route splitting, font asset fixes, responsive workspace navigation, Vercel configuration and release/rollback documentation.

## Verification

| Check | Result |
| --- | --- |
| Frontend lint | Passed |
| Production build | Passed without font or chunk-size warnings |
| Independent crypto tests | 2 passed, including Node/Web Crypto interoperability, tampering, wrong key and backup recovery |
| Chromium and Firefox browser suite | 20 passed, 10 per browser |
| Browser journeys | Login/logout/reload, assessment publication and submission, restricted retry after a lost response, privacy suppression, admin access, encrypted key rotation, live private-channel subscription and polling fallback |
| Responsive and keyboard checks | Public entry at 390, 768, 1366 and 1920 px; workspace navigation at 390 px; keyboard focus and network recovery |
| Backend regression | 32 tests and 263 assertions passed |
| Production bundle scan | Seed credentials and test answer strings absent |
| Initial JavaScript entry | 446.22 kB, 141.96 kB gzip, excluding route chunks and CSS |

The browser suite used an isolated seeded SQLite database, local Laravel, Reverb and Vite. The production build with Reverb configured also produced the optional Pusher chunk successfully.

## Release gates and exceptions

- Run the journeys against disposable PostgreSQL staging and verify Neon migration, workers, email delivery, storage and retention under PLAN-B-11.
- Independently review the encryption protocol and key handling before enabling hosted E2EE. Verify the supported browser versions in the deployment environment.
- Identified participation remains disabled in the frontend until the backend supplies an agreed authenticated identity contract.
- Verify Vercel preview and production deep links, HTTPS, CORS, security headers and WSS on deployed origins. No deployment was performed in this audit.
- Complete manual accessibility and contrast review across core screens and viewports. Automated checks cover selected navigation and layout scenarios.
- Agree performance budgets and assign release and rollback owners.

## Operational notes

Bearer tokens use session storage for reloads and remain exposed to same-origin scripts. Participant answers, decrypted responses and unlocked keys stay in memory. Reloading a participant flow can lose its answers and redeemed token. The idempotency key survives a tab reload to reduce duplicate submission risk. An ambiguous encrypted submission after reload may require support.

See the [release runbook](../plan/frontend/RELEASE-F11.md), [API contract](../plan/frontend/CONTRACT-F11.md) and [encryption protocol](../plan/frontend/PROTOCOL-F11.md).
