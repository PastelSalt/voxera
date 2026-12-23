# Voxera — Development & Repository Log

> **Repository Scope:** React + Material UI frontend (`/client`), Laravel modular-monolith API (`/server`), Neon PostgreSQL database target, and Vercel hosting configuration.  
> **Project:** *Voxera — Every voice matters.*  
> **Conventions:** All timestamps are recorded in Philippine Standard Time (`UTC+8`). Entries are ordered reverse-chronologically (newest at top).

---

## Changelog Entries

### 2026-12-23 09:30 PHT — Made the public repository easier to find and join

- Rewrote `README.md` around the demo link, features and a quick start. Added contributing notes, a code of conduct and issue and pull request templates.
- CI now also runs on pull requests to `main`.
- Rebuilt `README.md` on the pattern of the Kotoha fan site's: a product picture, badges, features by audience, how anonymity works, checks, and project details. New pictures were taken from a local run with demo data.
- The README now names two privacy modes: identified surveys are not available yet.
- On GitHub, set a new description, topics and website. End-to-end encryption was removed from the description and topics, because it is switched off.

---

### 2026-12-23 09:03 PHT — Work paused

- The owner paused work for now. `PAUSED.md` records what is still running, what to do on return and the known limits.
- The local app was stopped. The live site was left running.

---

### 2026-12-23 09:01 PHT — Maintenance mode

- The owner put Voxera into maintenance mode: fixes and security updates only. `README.md` says so and a new root `CLAUDE.md` records the rules.
- `composer audit` and `npm audit` reported no known advisories.
- Still open: no way to send email, no lasting file storage, and no operator contact on the legal pages (`VITE_OPERATOR_CONTACT` is unset).

---

### 2026-12-23 06:50 PHT — Email verification can be switched off

- `VOXERA_REQUIRE_EMAIL_VERIFICATION=false` lets an account create surveys and replace its key without verifying its email. It is on by default. The owner chose to switch it off on the live site, which sends no email, and accepts that accounts are unproven.
- Switched off: no verification email is sent, the sign-up screen says to sign in, and `email_verified_at` stays empty, so switching it back on asks those accounts to verify.
- What that allows: anyone can register an address that is not theirs. Organisations add members by email, so such an account could be added in the real owner's place and see its shared templates and frameworks. A forgotten password still cannot be reset without email.
- Noticed, not changed: signing in with an unverified account lands on the dashboard, not the verification screen, because the signed-out-only route redirects first.
- Where the app would expect to send email, it now says why it does not: a note on sign-up, in place of the password-reset form, and in place of the receipt form after submitting. The client asks `GET /api/v1/features`.
- The PHP suite ran out of memory at 128 MB; `phpunit.xml` now allows 512 MB.
- Checks: PHP 139 passed and 4 skipped on SQLite, Pint passed; client unit tests 64/64, lint clean, bundle 151.3 kB; all 38 Chromium browser tests before the notices, then the 4 new notice tests, the sign-up test, the public accessibility check and the journeys. Firefox and PostgreSQL were not run here.
- Deployed. On the live site `/api/v1/features` reports verification off and no email, the deep health check returns 200, and the sign-up and forgot-password pages show the notices. No account was created there.

---

### 2026-12-23 06:34 PHT — Production database connected

- The owner ran `scripts/connect-database.ps1`: `APP_KEY` and both database strings are set on Vercel, and every migration ran on the Neon database (35 tables).
- Redeployed. Checked on the live site: the deep health check returns 200, a missing survey returns 404, a wrong sign-in 401 and a request without a token 401. `maintain`, run once by hand, succeeded in 0.4 seconds. No errors in the last 15 minutes of logs.
- Not checked: registration, publishing, answering and exporting on the live site.

---

### 2026-12-23 06:24 PHT — Address changed to voxera-survey.vercel.app

- The site is at <https://voxera-survey.vercel.app>; `voxera.vercel.app` belongs to someone else. The first address, `voxera-gilt.vercel.app`, still answers.
- `APP_URL` and `FRONTEND_URL` on Vercel point to the new address. They apply from the next deployment.

---

### 2026-12-23 06:20 PHT — First Vercel deployment, Neon database created

- Created the Neon project `voxera` (Singapore, PostgreSQL 17) and the Vercel project `voxera` (Hobby plan), deployed to <https://voxera-gilt.vercel.app> from this computer. It is public. A first deployment goes to production, though a preview was intended.
- `vercel.json` now describes two services, the Vite client and the API built from `server/Dockerfile`, in `sin1`, and runs `voxera:maintain` every 15 minutes (the Hobby minimum). `.vercelignore` keeps `.env` files and local databases out of an upload.
- The image builds and runs. Checked: the pages, a deep link, the security headers and `/api/v1/health` answer. The database is **not connected**: `/api/v1/health?deep=1` returns 503 and requests that need data fail. No migration has run.
- `scripts/connect-database.ps1` sets `APP_KEY` and the two database strings and offers to migrate. The owner runs it, so the secrets pass through nobody else.
- Not working yet, whatever the database: account emails (`MAIL_MAILER=log`), so no account can be verified and none can create a survey; lasting file storage (`VOXERA_DISK=local`), so uploads and reports can be lost. There is no queue worker (`sync`) and no Reverb; live screens poll.
- Vercel is not connected to GitHub, so a push does not deploy.

---

### 2026-12-22 20:45 PHT — Stated limits, invitations from your own email, account export

- The privacy notice has a "What we cannot promise" section and the terms a "Limits of the service" section: no independent security or legal review, not tested under heavy use, with a screen reader or in Safari, and not for cases where being identified could put someone in danger. These were added after the owner's approval of the legal text, so they need approving.
- Invitations are written for the creator's own email app (`mailto:`). Each new code has its own email button, addressed to the person when their identifier is an email address. The Share page has "Invite by email". The server sends no invitations. Account emails (verification, password reset, receipts) still need an email provider.
- Settings, Profile has "Download my data": a JSON file with the account, organisations, assessments with questions and member lists, templates, question bank, events, frameworks, reports, sessions, public keys and activity. It holds no answers, secrets or times of member changes (`GET /api/v1/settings/export`).
- Fixed a race in the copy-link browser test: it could press a Share button on the survey list before the survey page had loaded, and so open another survey.
- Checks (2026-12-23 for Firefox and the screenshots): PHP 135 passed and 4 skipped on SQLite, 138 passed and 1 skipped on PostgreSQL, Pint passed; client unit tests 64/64, lint clean, build and bundle budget (151.2 kB); Chromium browser tests 37/37; screen layout checks passed; `composer audit` and `npm audit` found nothing. The PostgreSQL run caught a column in the account export that does not exist and that SQLite answered with its own name; fixed, with a test that fails on SQLite too.
- Firefox did not pass in one go. Two full runs each had 36 of 37: first the copy-link test above (fixed), then "changing page runs a view transition", which then passed 3 times out of 3 on its own. A slow machine is the likely cause; not proven.

---

### 2026-12-22 20:08 PHT — Maker credit, legal text approved, hosting chosen

- The public footer and README name Moeko Works, with its logo and website. The licence's copyright line names it too; the name and logo are not covered by the licence.
- The owner approved the privacy notice, terms and help text. A legal review has not been done.
- The owner plans to host on Neon and Vercel. The deployment checklist records what that needs. Nothing was deployed.
- `main` on GitHub now holds the showcase work (commit `604ac91`), after all four CI checks passed on the branch. No deployment started.

---

### 2026-12-22 19:54 PHT — Security update: league/commonmark

- The first GitHub run of the showcase branch failed `composer audit`: a medium advisory (GHSA-3jp3-hwvj-8g9p) published that day for `league/commonmark` below 2.11.1, which the Laravel framework depends on. Updated the lock file; nothing else changed.
- Checks: `composer audit` finds nothing; PHP 130 passed and 4 skipped on SQLite; `npm audit` in `client/` finds nothing.

---

### 2026-12-22 19:49 PHT — Licence: MIT

- The owner chose MIT. Added `LICENSE` and linked it from the README; the root `package.json` and `server/composer.json` already named it. Documents only, so no checks were rerun.

---

### 2026-12-22 19:45 PHT — Showcase M4: demo, first steps, demo data and README (local, not pushed)

- **Demo data:** the seeder now also builds a course review before and after (for comparison), a workplace pulse and an open day survey, with every question type, comments, a viewer colleague, question bank entries, invitations, an abuse case and audit entries. It fills every screen.
- **`/demo`:** answer a sample survey, then read sample results and what an organiser can and cannot see. It makes no API requests. The landing page has a "Try the demo" button beside the join box.
- **First steps:** a new account's dashboard lists create, add a question, publish and share; it ticks itself off and can be hidden. The assessment list now returns `questions_count`.
- README rewritten for a first-time reader, with pictures in `docs/images`, a short GIF and an architecture diagram. Added `SECURITY.md`. Corrected one threat-model line: the smallest group size is 3, not 1.
- **Open:** no licence is chosen yet (the owner's decision), and `client/public/social.png` still has to be uploaded as the repository's social image.
- On this computer the earlier demo database was renamed to `server/database/local.before-showcase.sqlite` and a fresh one seeded.
- Checks: PHP 130 passed and 4 skipped on SQLite; client lint; unit tests 61/61; build; first-load script 151.2 kB gzip (budget 160); Playwright 32/32 on Chromium and 32/32 on Firefox; screenshot layout checks.
- Not checked: a real phone, WebKit, a screen reader and PostgreSQL.

---

### 2026-12-22 17:58 PHT — Showcase M2: icons and motion (local, not pushed)

- Icons beside words for the 17 question types, statuses and privacy modes, empty screens, menus, main buttons and workspace sections.
- Four moments: result bars grow, grids wipe in, a chosen answer's mark draws while progress fills, and "Sent" stamps down as the stub tears. With reduced motion nothing moves.
- Checks: client lint; unit tests 52/52; build; first-load script 151.1 kB gzip; Playwright 30/30 on Chromium; screenshot layout checks.

---

### 2026-12-22 17:39 PHT — Showcase M1: one shell and confirmed actions (local, not pushed)

- The signed-in pages share one layout that stays put while pages change with a short transition; a top bar and shaped placeholders show loading.
- Actions say they are working, ignore a second press and confirm with a message.
- Checks: client lint; unit tests 52/52; build; first-load script 151.0 kB gzip; Playwright 24/24 on Chromium; screenshot layout checks.

---

### 2026-12-22 17:06 PHT — Showcase M0: fixes left over from the redesign (local, not pushed)

- Each page names itself in the browser tab, shared links get a preview image and description, and the old favicon colours and presentation font are gone.
- Checks: client lint; unit tests 47/47; build.

---

### 2026-12-22 17:02 PHT — Research and plan: showcase and production (documents only)

- Added `docs/research/PRODUCTION-SHOWCASE-RESEARCH-2026-12-22.md` (audit of what is missing, standards for motion, icons, empty screens and speed) and `docs/plan/PLAN-SHOWCASE-00.md` (phases M0 to M6, four decisions).
- The audit found misses from the redesign, not yet fixed: old favicon colours, the presentation screen's old font, and one browser title for every page.
- No application code changed, so lint, build and tests were not rerun.

---

### 2026-12-22 16:48 PHT — Interface redesign "Ballot", phases U1 to U6 (local, not pushed)

- Built `docs/plan/PLAN-UI-REDESIGN-00.md`, direction A, on `feat/client/ui-redesign`: new colours and self-hosted fonts; one question per screen under a stub that says who is asking; four workspace sections and a dashboard of what needs doing; tally-first results with each grid as one chart; a builder that edits the form as a document; a shorter landing page and one look for public, sign-in and error pages.
- **Changed for users:** stars are now numbered scales; the builder has Form and Settings views; the landing page no longer has the feature grid, use-case tabs or questions list; navigation labels changed. Rating and linear scales can carry labels for both ends (`low_label`, `high_label`, validated on the server).
- Updated the theme rule in `INSTRUCTIONS.md`, README, CODEMAP and the plan status. The screenshot layout check now allows a side panel that scrolls by itself.
- Checks: PHP 123 passed and 4 skipped on SQLite; client lint; unit tests 43/43; build; first-load script 150.6 kB gzip (budget 160); Playwright 18/18 on Chromium and 18/18 on Firefox; screenshot layout checks pass on all screens.
- Not checked: a real phone, WebKit, a screen reader, PostgreSQL (the only server change is input validation) and the load test.
- The local demo database gained a few "Seminar day feedback" assessments made while checking the screens.

---

### 2026-12-22 14:30 PHT — Research and plan: interface redesign (documents only)

- Added `docs/research/UI-DESIGN-RESEARCH-2026-12-22.md` (what is weak in the current interface, what other products and guidelines do, three directions) and `docs/plan/PLAN-UI-REDESIGN-00.md` (phases U1 to U6, waiting for a direction to be chosen).
- Added static mockups `docs/design/direction-a.html`, `direction-b.html`, `direction-c.html` and a side-by-side image `ui-directions.png`.
- Took fresh screenshots of the running local app; all layout checks passed. No application code changed, so build and tests were not run.

---

### 2026-12-22 12:44 PHT — Trust fixes and builder, Phases A and B (local, not pushed)

- Built `docs/plan/PLAN-TRUST-BUILDER-00.md` on `feat/trust/phase-a-b`.
- **Breaking:** publishing now needs who is asking, a contact, a retention period, a consent notice and at least one question. Minimum group size is at least 3 (lower stored values are raised). Written answers and uploads are withheld until `comment_min_group_size` (default 10). Three migrations.
- Participants see "About your data" before answering; the privacy notice covers roles, rights under RA 10173 and the National Privacy Commission. Fixed question-bank Likert choices being lost.
- Added number, time and grid questions, "I don't know" / "prefer not to answer", menus for branching, answer settings and scoring in place of the JSON boxes, wording hints, and "(optional)" in place of the asterisk.
- Checks: PHP 121 passed and 4 skipped on SQLite, 124 passed and 1 skipped on PostgreSQL 17 (the concurrency tests needed the new publishing fields); migrate and rollback, Pint, client lint, unit tests 22/22, build, first-load script 149.8 kB gzip (budget 160), layout checks pass. Playwright Chromium and Firefox: 33 of 36 passed in the full run; the 3 Firefox failures (two sign-in waits and one 240 s timeout) passed when rerun. Accessibility and builder journeys were rerun after the last changes; the whole suite was not.
- The local demo database was migrated and holds two "Workshop feedback" assessments made while checking the screens.
- Not checked: a real phone, WebKit, the live-session participant screen by eye, and the load test (updated for the new publishing fields, not run).

---

### 2026-12-22 11:37 PHT — Research: product standards

- Added `docs/research/PRODUCT-STANDARDS-2026-12-22.md`: what participants must be told, anonymity rules, expected features, what to leave out, guidelines, and a proposed order of work.
- Documentation only. No code changed, so lint, build and tests were not rerun.

---

### 2026-12-22 10:31 PHT — Visual refresh, direction B (local, not pushed)

- Built `docs/plan/PLAN-VISUAL-00.md` on `feat/client/visual-refresh`: shared layout components, grouped navigation, words instead of stored values, one primary action per screen, rebuilt creator screens and participant flow, lighter landing page on phones. Backend unchanged.
- Added `npm run test:unit` (replaces `test:crypto` in CI) and `npm run screenshots` (layout checks on every screen); the accessibility test now also covers the remaining creator screens and the admin screens.
- Checks: lint pass, unit tests 7/7, build pass, first-load script 149.5 kB gzip (budget 160), layout checks pass (68 problems before the work). Playwright Chromium and Firefox: 33 of 34 passed in one run; "unsent answers survive a reload and a replaced invitation code" failed once in Chromium (field not found within 5 s after the reload) and passed when rerun alone. Cause not confirmed; it looks like a slow dev server.
- Not checked: a real phone, WebKit, `php artisan test` (no server code changed).

---

### 2026-12-22 09:45 PHT — Visual improvement plan (draft)

- Added `docs/plan/PLAN-VISUAL-00.md`: findings from screenshots of the local app, three directions, and phases V0 to V5.
- Documentation only. No code changed, so lint, build and tests were not rerun.

---

### 2026-12-22 09:23 PHT — Production plan, Phases 1 to 7 (local parts)

- Fixed the audit findings: creator lists and visibility rules, invitation lifecycle, retention and account deletion, anonymity timing and release rules, attachment protection, login and public rate limits, neutral registration, queued mail, append-only activity records, indexes, caching, S3 disk, file handling and upload download.
- A visual pass found the landing page still calling ratings "unlinkable" and offering identified mode and live QR codes. Corrected, and widened the list filters.
- Creator screens pick from lists instead of typed IDs. Added accessibility and keyboard browser tests, a 160 kB first-load budget, the [requirement check](docs/audits/REQUIREMENTS-2026-12-22-0901-PHT.md) and the [re-check](docs/audits/RECHECK-2026-12-22-0922-PHT.md).
- Added the [threat model](docs/security/THREAT-MODEL.md), [deployment checklist](docs/operations/DEPLOYMENT-CHECKLIST.md), [runbook](docs/operations/RUNBOOK.md), `render.yaml`, `server/Dockerfile` (never built), [local start script](scripts/start-local.ps1) and load test. The health response no longer names the database.
- Checks: tests 99 passed and 4 skipped on SQLite, 103 passed on PostgreSQL 17; migrate and rollback, Pint, client lint, crypto tests, build and both dependency audits passed; browser tests passed in Chromium, Firefox and WebKit. Load test of 200 participants a minute: p95 312 ms with four API processes, 8 s with one.
- Not deployed, pushed or committed. CI has never run. Open: independent security review, legal review, hosting and accounts, real phone.

### 2026-12-22 08:07 PHT — Production Phase 0: safety net

- On branch `chore/ci/phase-0-safety-net`, added [CI](.github/workflows/ci.yml), [concurrency tests](server/tests/Concurrency/SubmissionConcurrencyTest.php) and the [Phase 0 task plan](docs/plan/PLAN-PRODUCTION-P0.md).
- Tests now refuse any server database whose name does not end in `_test`.
- Malformed ids return 404 through UUID route patterns. Without them PostgreSQL would raise a database error.
- Formatted `AnswerValidator.php`, which Pint rejected. Updated `GUIDE.md` (PHP 8.4.1+) and `CODEMAP.md`.
- Local results: `php artisan test` 49 passed and 3 skipped (PostgreSQL only); Pint passed; SQLite migrate and rollback passed; Playwright 20 passed in Chromium and Firefox.
- Not yet run: the CI workflow and anything on PostgreSQL. Committed locally, not pushed.

### 2026-12-22 07:57 PHT — Production readiness plan

- Added the [phased production plan](docs/plan/PLAN-PRODUCTION-00.md): Phases 0–7 covering all 26 audit findings, release gates and six open decisions. Documentation only; no code changed or tests run.

### 2026-12-22 07:51 PHT — Full codebase audit

- Added the [full audit report](docs/audits/FULL-AUDIT-2026-12-22-0751-PHT.md): 6 high, 9 medium and 11 low findings. No application code changed.
- Backend suite (32 tests), client lint, crypto tests (2) and build passed. Pint reported style issues in one file and `npm audit` reported 2 React Router advisories. Playwright and PostgreSQL were not run.

### 2026-12-19 18:52 PHT — F11 local verification complete

- Frontend lint and build passed, with 2 crypto tests and 20 Chromium/Firefox E2E tests passing against isolated Laravel, SQLite and Reverb. Backend regression passed 32 tests and 263 assertions.
- Recorded the [F11 audit](docs/audits/FRONTEND-F11-AUDIT-2026-12-19-1851-PHT.md), release runbook and protocol. PostgreSQL staging, deployed Vercel verification, independent security review and manual accessibility review remain open.

### 2026-12-19 18:47 PHT — F11 browser verification

- Fixed mobile workspace header overflow found by browser testing. Added real Reverb private-channel fallback and encrypted historical-key rotation tests.
- Targeted Chromium and Firefox checks passed. Running the complete isolated suite before recording the release audit.

### 2026-12-19 18:37 PHT — F11 frontend integration in progress

- Connected Sanctum bearer authentication, assessment and participant flows, results, templates, settings, governance and live polling. Added encrypted backup and response handling behind a hosted feature flag.
- Frontend lint, production build and independent encryption tests pass. Browser tests are running against an isolated seeded database.

### 2026-12-19 17:57 PHT — Production readiness plans

- Added frontend and backend release plans covering API integration, encryption, PostgreSQL/Neon migration, retention, storage, operations and recovery.
- Updated both master plan indexes and verified their links. Implementation remains planned.

### 2026-12-19 17:50 PHT — Backend functional audit

- Added repeatable development fixtures and seeded the local SQLite database. The seeder rejects remote database hosts and non-development environments.
- Expanded automated coverage for question types, account recovery, maintenance and seeded API flows. The suite passed 32 tests with 263 assertions, and the HTTP smoke script passed 13 checks.
- Fixed optional short-text bounds validation. Frontend lint and build passed with existing font and bundle-size warnings.
- Recorded findings and verification limits in [the timestamped audit](docs/audits/BACKEND-AUDIT-2026-12-19-1750-PHT.md).

### 2026-12-19 17:25 PHT — Backend implementation

- Added Laravel API flows for accounts, assessment drafts and publishing, invitations, anonymous submissions, templates, question bank, results, exports, live sessions and governance.
- Added PostgreSQL migrations, Reverb private-channel authorization, queued receipts and reports, scheduled expiry, privacy suppression and account safeguards.
- Added backend setup instructions and feature tests. Local tests use SQLite. A local Reverb WebSocket handshake and private-channel authorization succeeded. PostgreSQL concurrency and frontend API integration remain unverified.

### 2026-12-17 18:25 PHT — Frontend Browser E2E Audit

- Ran local browser flows against Vite at `127.0.0.1:5173`: public routes, privacy/help/legal copy, quick-join URL normalization, help search/reset, accountless participant consent → answer → review → submit, unknown assessment handling, and unauthenticated redirects across creator routes.
- Responsive checks found no document horizontal overflow on landing and privacy architecture at 390×844, 768×1024, 1366×768, and 1440×900; participant intro/take/review/done/unknown states fit at 390px. Browser console error list was empty on tested pages.
- Found and fixed blank login/register first paint while `/auth/me` loads: guest routes now render immediately when no local auth hint exists.
- Limits: authenticated creator flows could not be exercised because this local setup has no configured authenticated backend/demo session; remaining creator UI route states therefore received redirect-only checks. Capacity/closed/revoked/E2EE and CSV/QR download behaviors were not fully exercised. No automated persistent E2E suite has been added.
- Environment finding: Vite proxy logs show `ECONNREFUSED 127.0.0.1:8000` for `/api/v1/auth/me`; backend was not running. `npm.cmd run lint --prefix client` passes with 0 errors/warnings and `npm.cmd run build --prefix client` succeeds with existing font asset and >500 kB bundle warnings.

### 2026-12-17 17:10 PHT — Shared 14-Type Question Renderer

- Added participant question renderer for the full catalog: choice, multi-select, text, boolean, scale, dropdown, checkbox, date, ranking, and file attachment controls. Reused by the participant runner.
- Validation: `npm.cmd run lint --prefix client` passes with 0 errors and 0 warnings. `npm.cmd run build --prefix client` succeeds with font path and bundle size warnings.
- Limitation: renderer is not yet wired into the assessment preview; question-specific validation and attachment upload are local only.

### 2026-12-17 16:45 PHT — Settings, Organization, Frameworks and Admin (`PLAN-F-10`)

- Added profile, key metadata/rotation prototype, and active-session settings routes; organization workspace and framework disclaimer pages; and role-protected platform admin overview, users, abuse, catalog, and audit-log routes.
- Validation: `npm.cmd run lint --prefix client` passes with 0 errors and 0 warnings. `npm.cmd run build --prefix client` succeeds with existing font path and bundle size warnings.
- Limitations: settings/org/admin mutations are illustrative UI only; backend RBAC, persistence, session revocation, key wrapping and real key lifecycle are not connected.

### 2026-12-17 16:10 PHT — Live Sessions and Event Mode (`PLAN-F-09`)

- Added live session list, control room, presentation view with fullscreen/escape shortcuts, event list/control, public event hub and code-based participant runner with local offline queue state.
- Validation: `npm.cmd run lint --prefix client` passes with 0 errors and 0 warnings. `npm.cmd run build --prefix client` succeeds with font and chunk-size warnings.
- Limitations: counts and events are static demo values; no polling/WebSocket integration, QR sheet, timed retries, server submit or event CRUD is wired.

### 2026-12-17 15:05 PHT — Results and Privacy Suppression (`PLAN-F-08`)

- Added results dashboard with zero-response and small-group suppression states, accessible chart/table toggle, CSV formula-injection sanitizer and summary download, plus reports/exports and historical comparison prototype routes.
- Validation: `npm.cmd run lint --prefix client` passes with 0 errors and 0 warnings. `npm.cmd run build --prefix client` succeeds with existing font resolution and bundle-size warnings.
- Limitations: no client-side decryption/key unlock, real analytics API, historical data or async export jobs are connected; chart is a lightweight local distribution view.

### 2026-12-17 14:20 PHT — Templates and Question Bank (`PLAN-F-07`)

- Added browser-local templates library, immutable version history with new-version publishing, schema-metadata JSON export, bounded template JSON import, and reusable question bank with search and archive.
- Added protected routes and enabled workspace navigation links for assessments, templates, and question bank.
- Validation: `npm.cmd run lint --prefix client` passes with 0 errors and 0 warnings. `npm.cmd run build --prefix client` succeeds with existing font resolution and bundle-size warnings.
- Limitations: template editor currently creates version snapshots without a full question editor; imported schema validation is foundational and usage counts are illustrative.

### 2026-12-17 13:42 PHT — Accountless Participant Flow (`PLAN-F-06`)

- Added local public assessment mock service, consent/privacy intro, invite verification with URL token stripping, participant answer runner with tab-scoped draft and idempotency key, review/submit, confirmation and isolated receipt UI, plus a reusable terminal state card.
- Validation: `npm.cmd run lint --prefix client` passes with 0 errors and 0 warnings. `npm.cmd run build --prefix client` succeeds with existing font resolution and bundle-size warnings.
- Limitations: only the demo assessment is available, backend idempotency and token cryptography are simulated, runner does not yet render all question types, and offline retries need the live API integration.

### 2026-12-17 13:05 PHT — Builder and Preview Prototype (`PLAN-F-05`)

- Added new assessment wizard, local crash-recovery draft storage, autosave status, all 14 question type choices, accessible move controls, published structure lock, timezone-labelled schedule fields, publish readiness dialog, and desktop/mobile preview route.
- Validation: `npm.cmd run lint --prefix client` passes with 0 errors and 0 warnings. `npm.cmd run build --prefix client` succeeds with existing font resolution and bundle-size warnings.
- Limitations: option-specific editors, conditional visibility, scoring, multiple sections, and server persistence are not implemented yet.

### 2026-12-17 12:34 PHT — Assessment Hub and Distribution (`PLAN-F-04`)

### 2026-12-17 12:34 PHT — Assessment Hub and Distribution (`PLAN-F-04`)

- Added local mock assessment service, searchable/filterable assessment directory with URL-synced controls, control center with separate response and eligibility meters, share page with copyable link and QR SVG/PNG downloads, and membership-only CSV roster import preview.
- Updated dashboard with mock KPIs, active assessment capacity, and quick links. Added `qrcode` client dependency.
- Validation: `npm.cmd run lint --prefix client` passes with 0 errors and 0 warnings. `npm.cmd run build --prefix client` succeeds; Vite still reports font path and main bundle size warnings.
- Limitations: actions use browser-local mock state; route role guards are auth-only, CSV preview is local-only, and responsive visual checks were not run.

### 2026-12-17 12:05 PHT — Creator Authentication and Recovery (`PLAN-F-03`)

- Added API auth service, app-wide auth bootstrap/context, `BroadcastChannel` and storage-event session synchronization, guest/protected route guards, and routes for email verification, password recovery, and security onboarding.
- Replaced login/register scaffolds with validated, double-submit-guarded forms. Added generic credential errors, registration password checklist/progress, verification resend cooldown, reset forms, and local X25519 recovery-key confirmation prototype.
- Validation: `npm.cmd run lint --prefix client` passes with 0 errors and 0 warnings. `npm.cmd run build --prefix client` succeeds with existing font resolution and bundle-size warnings.
- Laravel auth endpoints are not present/verified here; flows require the documented backend contract. Recovery key setup is a browser prototype and does not persist server-side.

### 2026-12-17 11:18 PHT — Public Pages and Landing Enhancements (`PLAN-F-02`)

- Added shared public layout/footer and informational reading page component; implemented privacy architecture, searchable help, privacy notice, and terms routes.
- Expanded landing page with sanitized quick-code join, use-case switcher, FAQ, privacy disclosure, and shared footer. Added reduced-motion and print styles.
- Validation: `npm.cmd run lint --prefix client` passes with 0 errors and 0 warnings. `npm.cmd run build --prefix client` succeeds; Vite warns about font asset resolution and the >500 kB main chunk.
- Responsive visual checks at target viewport sizes have not been performed. Public informational routes make no API calls.

### 2026-12-17 10:32 PHT — Complete Remaining `PLAN-F-01` Recovery Hooks

- Added a single-flight Sanctum CSRF cookie refresh and one retry for HTTP 419 responses. Added 401 session-expiry event and non-dismissible sign-in recovery modal with sanitized return path.
- Validation: `npm.cmd run lint --prefix client` passes with 0 errors and 0 warnings. `npm.cmd run build --prefix client` succeeds; Vite continues to report font asset resolution and bundle-size warnings.
- Session recovery preserves drafts only when a page has registered draft recovery; no global dirty-form registry exists yet.

### 2026-12-17 10:15 PHT — Frontend Foundation (`PLAN-F-01`)

- Added shared offline, crash boundary, page-state, confirmation, unsaved-change, copyable-field and participant-shell primitives; added guarded storage and redirect utilities, toast provider, and 403/503 routes.
- Expanded `services/api.js` with a 15-second default timeout, credentials, request headers, and normalized `ApiError` fields.
- Validation: `npm.cmd run lint --prefix client` passes with 0 errors and 0 warnings. `npm.cmd run build --prefix client` succeeds; Vite reports font asset resolution and large chunk warnings.
- Follow-up within this plan: Sanctum 419 refresh and session-expired 401 draft recovery are not yet connected. Responsive visual QA was not run.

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
