# Phase 0: Safety Net

**Roadmap:** [PLAN-PRODUCTION-00](PLAN-PRODUCTION-00.md). **Branch:** `chore/ci/phase-0-safety-net`. **Goal:** every change is checked on SQLite and PostgreSQL.

**Constraints:** commit and push only when asked. No write to a real database. One heavy job at a time. PostgreSQL tests may only touch a database whose name ends in `_test`. CI uses PHP 8.4 because `composer.lock` needs `>=8.4.1`.

| # | Task | Files | Verified by |
| --- | --- | --- | --- |
| 1 | Format the file Pint rejects | `server/app/Modules/Assessments/Services/AnswerValidator.php` | `vendor/bin/pint --test` |
| 2 | Refuse to run tests against a database not named `*_test` | `server/tests/TestCase.php`, `server/tests/Unit/TestDatabaseGuardTest.php` | Unit test seen failing, then passing |
| 3 | A malformed id returns 404, never a database error (PostgreSQL rejects non-UUID text) | `server/routes/api.php`, `server/tests/Feature/MalformedIdTest.php` | Feature test on SQLite; PostgreSQL in CI |
| 4 | Concurrent capacity, redemption and idempotent retry, with real parallel processes held on a row lock | `server/tests/Concurrency/`, `server/phpunit.xml` | PostgreSQL in CI; skipped on SQLite |
| 5 | CI workflow: backend on SQLite and PostgreSQL, Pint, audits, client checks, Playwright | `.github/workflows/ci.yml` | A green run on GitHub; E2E run locally first |
| 6 | Record results | `LOG.md`, `CODEMAP.md`, `GUIDE.md` | Docs match the code |
