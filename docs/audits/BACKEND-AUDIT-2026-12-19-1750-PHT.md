# Voxera backend functional audit

**Recorded:** 2026-12-19 17:50:07 PHT (UTC+08:00)

## Result

The local automated checks passed after one validation fix. The configured local database is SQLite.

| Check | Result |
| --- | --- |
| Laravel PHPUnit suite | 32 passed, 263 assertions |
| Local HTTP smoke script | 13 checks passed |
| Local migrations | 13 new migrations applied successfully |
| Demo seeding | Ran twice without duplicate fixtures |
| Frontend lint | Passed |
| Frontend production build | Passed with warnings |
| Git whitespace check | Passed |

## Coverage

- Account registration, verification, password reset, token revocation and role boundaries.
- Assessment editing, stale version rejection, publishing, conditional visibility and idempotent submissions.
- Valid and invalid answers for 13 question types, plus file upload validation and attachment retrieval for the remaining type.
- Anonymous result suppression, encrypted envelope checks, receipt dispatch and report generation.
- Template lineage, organization access revocation, live session authorization and admin moderation.
- Scheduled state changes and retention cleanup.
- Real HTTP requests against the seeded local API, including creator and administrator login and logout.

## Seeded local data

The local SQLite database contains two demo accounts, three assessments, six anonymous responses, one live session, one organization, one template and one question-bank item. The demo accounts and live code are documented in the server README. The seeder rejects non-development environments and remote database hosts.

## Findings

- The question schema rejected a short-text configuration containing only a maximum length. Optional bounds are now validated independently and checked together when both are present.
- Frontend build warnings remain for unresolved font asset references and a JavaScript chunk above 500 kB.

## Limits

- PostgreSQL and Neon migrations, locking and concurrent submissions were not exercised. No local PostgreSQL service was available.
- The PHP suite uses in-memory SQLite and fakes queued delivery in relevant tests. Real email delivery and production queue processing were not verified.
- Frontend lint and build do not verify browser-to-API integration. Browser-side encryption remains unverified.
- No load test or full browser end-to-end run was performed in this audit.

## Reproduction

Run php artisan test from the server directory. With the local API running and demo data seeded, run scripts/smoke-local.ps1. Run npm.cmd run lint and npm.cmd run build from the client directory.
