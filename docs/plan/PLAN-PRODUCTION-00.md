# Voxera Production Readiness Plan

> **For agentic workers:** this is the phase roadmap. Before starting a phase, write its task-by-task plan with `superpowers:writing-plans` (failing test, implementation, passing test, commit), then run it with `superpowers:executing-plans` or `superpowers:subagent-driven-development`.

**Goal:** Take Voxera from commit `0369721` to a production release that real participants can trust.

**Architecture:** Keep the current modular monolith: React client on Vercel, Laravel API with a queue worker, scheduler and Reverb, PostgreSQL on Neon, private object storage. Fix correctness first on a PostgreSQL-backed CI, then privacy and security, then deploy to staging and release through a written gate.

**Tech Stack:** PHP 8.3+, Laravel 13, Sanctum, Reverb, React 19, Vite, MUI, Playwright, PostgreSQL (Neon). `PROJECT-SPECS.md` §14 names Node and MongoDB as provisional; the implemented Laravel stack stays.

**Spec:** [`PROJECT-SPECS.md`](../../PROJECT-SPECS.md). **Evidence:** [full audit, 2026-12-22](../audits/FULL-AUDIT-2026-12-22-0751-PHT.md) (IDs H1–H6, M1–M9, L1–L11). **Related:** [PLAN-B-11](backend/PLAN-B-11.md), [PLAN-F-11](frontend/PLAN-F-11.md), [RELEASE-F11](frontend/RELEASE-F11.md).

## Global Constraints

- "Never add direct foreign keys (`user_id`, `membership_id`, `invitation_credential_id`) onto anonymous response records, and never log participant IP/user-agent metadata alongside anonymous submissions."
- "Never advertise 'absolute anonymity' in UI copy or documentation."
- Accountless participation stays (FR-004).
- After code changes run client `lint` and `build` and `php artisan test`, and record results in `LOG.md`. Keep `CODEMAP.md`, `README.md` and `GUIDE.md` accurate.
- Never commit `.env` files or secrets. Ask before any write to a real database. Commit and push only when asked.
- One heavy job at a time on the development laptop.

## Review Focus

Likely failures that no existing test covers. Each is pinned to a phase's exit test.

1. Two participants submit at the same moment with one place left: exactly one is accepted (Phase 0).
2. The assessment closes while a participant is still answering: a clear message appears and answers stay on screen (Phase 1).
3. A creator reissues a code while the old token is still open: the old token is refused (Phase 1).
4. Retention runs while an export is being generated: purged data cannot be downloaded (Phase 1).
5. The mail provider is down during registration: the account is created and verification can be resent (Phase 3).

## Decisions needed

The recommended option is assumed below until you choose otherwise.

| ID | Question | Recommended | Other option | Needed by |
| --- | --- | --- | --- | --- |
| D1 | Who must an anonymous response be hidden from? | Creators and participants. A token-to-code link exists only until submit, and the privacy notice says a database operator could still correlate records. | Also hidden from the operator: blind-signature credentials, a much larger design needing cryptographic review. | Phase 1 |
| D2 | Identified mode (FR-011) | Reject it in the API for launch, build it afterwards. Spec §22 "distinguishes identified and anonymous" is then only partly met. | Build it before launch (adds a respondent identity flow). | Phase 1 |
| D3 | End-to-end encryption (FR-015) | Off at launch. Rely on TLS and provider disk encryption, and say so. FR-015 is then only partly met. | Encrypt answers in the application, or finish an external review and enable E2EE. | Phase 2 |
| D4 | When do anonymous results appear? | Only after the assessment closes and the group minimum is met. | In batches of at least the group minimum while open. | Phase 2 |
| D5 | How long is a deleted assessment kept? | 30 days, then hard delete. | Delete immediately. | Phase 1 |
| D6 | Where does the backend run? | Render (web, worker, scheduler, Reverb), Neon, S3-compatible private storage, a transactional email provider. Check current plan costs first. | Another host that runs long-lived PHP processes. | Phase 6 |

**About H3 and D1.** The audit suggested marking a member "submitted" only when the response arrives. That needs the server to know which member a token belongs to, so it is a privacy decision as well as a bug fix. Phase 1 assumes the recommended D1.

---

## Phase 0: Safety net

**Outcome:** every later change is checked automatically on SQLite and PostgreSQL.

| Task | Work | Files | Done when |
| --- | --- | --- | --- |
| 0.1 | Format the one failing file | `server/app/Modules/Assessments/Services/AnswerValidator.php` | `pint --test` passes |
| 0.2 | CI: backend tests on SQLite and on a PostgreSQL service; Pint; client lint, crypto tests, build; `composer audit`; `npm audit` (report only until Phase 3) | `.github/workflows/ci.yml` | Green run on GitHub (M9) |
| 0.3 | Fix whatever PostgreSQL exposes (migrations, locks, types) | `server/database/migrations/`, affected controllers | Full suite green on PostgreSQL; `migrate:fresh` then `migrate:rollback` succeed |
| 0.4 | Concurrency test with two real connections: capacity, invitation redemption, idempotent retry | `server/tests/Concurrency/SubmissionConcurrencyTest.php` | Capacity never exceeded; one response per key |
| 0.5 | Add the Playwright suite (Chromium and Firefox) to CI and fix failures | `.github/workflows/ci.yml`, `client/tests/` | E2E job green |

**Exit:** CI is required for merging into `main`.

## Phase 1: Broken features and data lifecycle

**Outcome:** creator features work, nobody is locked out, data is deleted when promised. Needs D1, D2, D5.

| Task | Work (finding) | Files | Exit test asserts |
| --- | --- | --- | --- |
| 1.1 | Select base columns before `selectSub` (H1) | `TemplateController.php` | Template and question rows contain `id` and `title` |
| 1.2 | Validate `sections.*.questions.*.id` as `sometimes\|string\|max:64\|distinct` (H2) | `AssessmentController.php` | Saving a rule returns 200; re-saving a template copy returns 200 |
| 1.3 | Invitation lifecycle (H3): verify no longer uses up the code or marks `submitted`; the token row holds the code's id until submit; the submit transaction deletes the token, marks the code used and the member `submitted`, so one code can never submit twice; no per-member time is written; the same code can be re-verified until used, replacing the old token; the creator can reissue for a member who has not submitted | `ParticipationController.php`, `PublicAssessmentController.php`, new migration, `client/src/services/publicAssessmentService.js`, roster UI | Verify twice then submit gives 201; roster is `pending` before submit and `submitted` after; reissue kills the old token (409) |
| 1.4 | Survive reload and closing: keep unsent answers and token in `sessionStorage`, clear on success; show a clear message on 409 and keep the answers | participant page and service under `client/src/` | E2E: reload keeps answers; closed assessment shows a message with answers visible |
| 1.5 | Purge soft-deleted assessments with `withTrashed()`, hard delete after the D5 window, delete all private files; an export job checks again before saving (H5) | `MaintainVoxera.php`, `GenerateAssessmentReport.php` | No rows or files remain after the window; a racing export is not downloadable |
| 1.6 | Account deletion and admin suspension close the creator's assessments and live sessions in the same transaction (H6) | `SettingsController.php`, `GovernanceController.php` | Public submit returns 409 after either action |
| 1.7 | Reject `identified` in create, update and publish (M1, D2) | `AssessmentController.php`, client mode picker, `PrivacyArchitecturePage` | API returns 422 |
| 1.8 | Lowercase email before the `unique` check (L1) | `SettingsController.php`, `AuthController.php` | Case-variant change returns 422 |

**Exit:** all High findings except H4 are closed, each with a regression test.

## Phase 2: Privacy hardening

**Outcome:** what the product says about anonymity is true. Needs D3, D4.

| Task | Work (finding) | Files | Exit test asserts |
| --- | --- | --- | --- |
| 2.1 | Remove timing joins (H4): coarsen or drop `redeemed_at`, token `expires_at`, `consumed_at`, `idempotency_keys.created_at`; stop anonymous submissions writing an exact `assessments.updated_at` | `ParticipationController.php`, `PublicAssessmentController.php`, new migration | No stored timestamp pairs a member or token with one response |
| 2.2 | Apply the D4 release policy to analytics, responses, exports, compare and live state (M2) | `ResultPrivacy.php`, `ResultsController.php`, `LiveController.php` | Open anonymous assessment returns suppressed results on every route. Decide live-session behaviour in this task: aggregate-only on close, or batches |
| 2.3 | Attachments require the submission token; random filenames; strip or warn about PDF metadata; per-assessment quota and orphan cleanup (M3) | `PublicAttachmentController.php`, participant upload UI, `MaintainVoxera.php` | Upload without token returns 401; original name never returned |
| 2.4 | Lock consent, scoring and retention once responses exist; dates may only extend (M4) | `AssessmentController.php`, builder UI | Change after a response returns 409 |
| 2.5 | Rewrite privacy, help and terms text to match D1, D3 and D4; add operator contact, retention periods and deletion process | `PrivacyPolicyPage.jsx`, `TermsPage.jsx`, `PrivacyArchitecturePage`, help page | Owner approves the wording |
| 2.6 | Written threat model, including database row ordering, backups and host access logs | `docs/security/THREAT-MODEL.md` | Every residual risk is either fixed or disclosed |

**Exit:** H4, M1–M4 closed; public wording approved.

## Phase 3: Security and account hardening

| Task | Work (finding) | Done when |
| --- | --- | --- |
| 3.1 | Per-IP and per-email login limits; `trustProxies` for the chosen host; submit limits scoped by assessment so a classroom on one address works (M5) | Tests: spraying is throttled; 40 participants behind one IP can submit |
| 3.2 | Require the current password to rotate keys (M6) | 403 without it |
| 3.3 | Equal bcrypt cost for the dummy hash; neutral registration response (L3) | Same status and message for new and taken email |
| 3.4 | Queue verification and reset mail (L4) | Review Focus 5 test passes |
| 3.5 | Upgrade to React Router 7; reject control characters in `sanitizeRedirect` (L2) | `npm audit` clean; E2E green; `npm audit` becomes blocking in CI |
| 3.6 | Record failed logins; block update and delete on audit logs at the database (L7) | PostgreSQL test proves the block |
| 3.7 | Production CORS lists only deployed origins; build fails when `VITE_API_BASE_URL` is missing on Vercel (L10) | Test and build check pass |
| 3.8 | Independent security review (`/security-review` plus a second reviewer) | No open High or Medium findings |

## Phase 4: Data, performance and files

| Task | Work (finding) | Done when |
| --- | --- | --- |
| 4.1 | Add indexes on foreign keys (L6) | Query plans on seeded data use them |
| 4.2 | Case-insensitive search on PostgreSQL (L5) | Mixed-case search test passes on PostgreSQL |
| 4.3 | Cache analytics by assessment version; live state reads the cache (M8) | 10,000-response assessment: analytics under 1 s, polling does no rescoring |
| 4.4 | Replace hard-coded `Storage::disk('local')` with a configured private disk; add the S3 adapter | Upload, download, expiry and purge tests pass on the S3 disk |
| 4.5 | Longer timeouts for upload and download; one upload size limit; keep PNG transparency and photo orientation (L8, L9) | 10 MB upload succeeds on a throttled connection |
| 4.6 | Failed-job handling, retries and timeouts for report, receipt and broadcast jobs | A forced failure is retried, then visible in `failed_jobs` |

## Phase 5: Product completeness

| Task | Work | Done when |
| --- | --- | --- |
| 5.1 | Attachment download on the results page (M7) | E2E downloads an uploaded file |
| 5.2 | List my organizations and my reports; show whether email receipts are enabled (gaps in [CONTRACT-F11](frontend/CONTRACT-F11.md)) | No screen asks the user to type an ID; receipt option hidden when disabled |
| 5.3 | Walk every `PROJECT-SPECS.md` §22 criterion and each High-priority requirement in §12 | A table in `docs/audits/` marks each met, partly met or deferred |
| 5.4 | Accessibility: keyboard, focus, labels, error announcements, contrast (WCAG 2.1 AA) on participant and creator flows | No serious issues in an automated scan and a manual keyboard pass |
| 5.5 | Widths 390, 768, 1366, 1920; Chromium, Firefox, Safari or a WebKit run; a real Android phone | Checklist recorded |
| 5.6 | Bundle budget and font warnings (PLAN-F-11 §F11.6) | Main chunk at most 160 kB gzip (142 kB today), checked in CI |
| 5.7 | Update `server/README.md`, `CODEMAP.md`, `README.md`, `GUIDE.md` (L11) | Docs match the code |

## Phase 6: Infrastructure and staging

**Needs D6.** Creating accounts, services and paid resources is the owner's step or needs explicit approval.

| Task | Work | Done when |
| --- | --- | --- |
| 6.1 | Container or host blueprint for API, queue worker, scheduler and Reverb | `server/Dockerfile`, `render.yaml`; a fresh deploy starts all four |
| 6.2 | Separate staging and production Neon branches; pooled app connection, direct migration connection | Migrations run from the pipeline on staging |
| 6.3 | Secrets in the host store; `APP_ENV=production`, `APP_DEBUG=false`, HTTPS, stable `APP_KEY` backed up safely | Config checklist signed off; health output no longer names the database driver |
| 6.4 | Email provider with SPF, DKIM, DMARC | Verification, reset and receipt mail arrive |
| 6.5 | Error tracking, redacted structured logs, uptime checks on `/up` and `/api/v1/health?deep=1`, alerts for errors, queue backlog, scheduler silence | A forced fault raises an alert |
| 6.6 | Backups for database and private objects; restore rehearsal | Restore into an empty environment passes; recovery time recorded |
| 6.7 | Vercel preview and production environments, API and WebSocket origins | Deep links and security headers verified |
| 6.8 | Full E2E and manual journeys against staging, including Reverb disconnect | All PLAN-B-11 §3 and PLAN-F-11 §3 scenarios recorded |

## Phase 7: Release gate and launch

1. Load test staging at the expected peak (assume 200 participants submitting within one minute until the owner gives a number): no errors, 95th percentile under 2 s.
2. Repeat the full audit on the release candidate. No open High; every open Medium has a named owner and reason.
3. Write `docs/operations/RUNBOOK.md`: deploy, migrate, roll back or forward-fix, restore, secret rotation, incident and data-subject requests.
4. Legal and privacy review of the notice for the places Voxera will operate (in the Philippines, the Data Privacy Act of 2012).
5. Owner approves the gate in a timestamped audit; only then run production migrations.
6. Release to a small pilot group first, watch for one week, then open up.

## After launch

Identified mode (if deferred by D2), E2EE after external review, encrypted attachments and exports, operator-blind credentials (D1 alternative), and the spec's Phase 5 research and institutional features.

## Coverage

| Findings | Phase |
| --- | --- |
| M9 | 0 |
| H1, H2, H3, H5, H6, M1, L1 | 1 |
| H4, M2, M3, M4 | 2 |
| M5, M6, L2, L3, L4, L7, L10 | 3 |
| M8, L5, L6, L8, L9 | 4 |
| M7, L11 | 5 |

Order: 0 → 1 → 2 → 3, then 4 and 5 in either order, then 6 → 7.
