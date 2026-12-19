# PLAN-B-11 — Production Database Migration & Backend Release Readiness

**Status** — Planned

**Target** — Staging migration rehearsal and production release gate

**Dependencies** — [PLAN-B-01](PLAN-B-01.md) through [PLAN-B-10](PLAN-B-10.md), [PLAN-F-11](../frontend/PLAN-F-11.md)

**Evidence** — [Local backend audit](../../audits/BACKEND-AUDIT-2026-12-19-1750-PHT.md) and [project specifications](../../../PROJECT-SPECS.md)

## 1. Goal and boundaries

Validate the Laravel API against PostgreSQL and Neon, close privacy and operational gaps, and establish a rehearsed migration and recovery process. Local SQLite tests and seeded fixtures provide a starting point. Production readiness remains unverified.

| In scope | Outside this plan |
| --- | --- |
| Database migrations, integrity and concurrency tests, privacy and retention, private storage, deployment operations, security and recovery | New product features, frontend implementation, copying development accounts into production |

## 2. Work sequence

### B11.1 — Database and migration inventory

1. Inventory all migrations, existing environments, data volumes and schema differences. Establish whether production is a fresh database or requires a data migration.
2. Review PostgreSQL types, identifiers, foreign keys, indexes, constraints and migration ordering. Verify the PostgreSQL-only invariants and any SQLite-specific behavior.
3. Define separate development, staging and production Neon branches. Use a direct migration connection where needed and a pooled application connection when appropriate. Keep credentials in the deployment secret store.
4. Define a data migration strategy if existing records need transfer. Reconcile counts, identifiers, ownership and privacy invariants. Exclude demo accounts and synthetic responses from production.
5. Run migrations on a disposable PostgreSQL database and a disposable Neon branch. Test fresh installation and upgrade from a representative prior schema.

### B11.2 — Integrity and concurrency

1. Run the feature suite against PostgreSQL in CI alongside the fast SQLite suite. Verify database constraints and rollback behavior on representative data.
2. Exercise simultaneous submissions, invitation redemption, capacity limits, version conflicts and idempotent retries using separate database connections.
3. Test scheduled opening, closing, live timers and simultaneous state changes under contention. Verify transaction retry behavior and lock duration.
4. Test export generation and retention running concurrently. Prevent expired or purged data from becoming available through a newly completed export.

### B11.3 — Privacy, retention and storage

1. Fix retention for soft-deleted assessments. Define deletion, archival and legal retention behavior explicitly, including response records, receipts, exports and attachments.
2. Make cleanup resilient to partial failures and retries. Cover private files, orphaned uploads and report expiry. Verify counts and storage after each cleanup path.
3. Replace hard-coded local storage access with a configurable private storage disk where deployment requires shared durable storage. Test authorization, signed or authenticated downloads, expiry and deletion across instances.
4. Review anonymous response separation, logging, rate limiting and timing metadata. Assess differencing attacks against repeatedly updated small-group results and agree on a release policy.
5. Review account deletion and historical key recovery. Confirm the consequences of deleting wrapped keys before finalizing the retention and recovery policy.
6. Verify identified-mode semantics. The current submission path stores a null respondent user ID for every mode. Define and test the authorized identity behavior while keeping anonymous responses unlinkable.

### B11.4 — Security and API contract

1. Review authentication transport with PLAN-F-11. Test token revocation, CSRF where applicable, CORS, session expiry and role boundaries.
2. Review E2EE protocol and client test vectors with an independent security review. The API can validate envelope structure, but cannot establish that a client encrypted correctly.
3. Test authorization on every resource, including report downloads, attachments, organizations, live channels and admin routes. Confirm admin access cannot expose confidential responses.
4. Review rate limits, request size limits, upload validation, error redaction and upstream access logs. Confirm secrets, IP metadata and answer payloads are handled according to the privacy policy.
5. Review dependencies and production configuration. Configure HTTPS, APP_ENV=production, APP_DEBUG=false, a stable protected APP_KEY and an approved mail transport.

### B11.5 — Runtime and operations

1. Choose the hosting topology for Laravel, queue workers, scheduler and Reverb. Configure durable private storage and shared cache where multiple instances require them.
2. Configure process supervision, worker restarts, queue timeouts, failed-job handling and scheduler health monitoring.
3. Configure health probes, structured redacted logs, metrics and alerts for API errors, database availability, queue backlog and live connections.
4. Establish backup and restore procedures for PostgreSQL, private objects and required encryption material. Agree on recovery objectives and rehearse a restore into an isolated environment.
5. Document secret rotation and its effects on tokens, invitation hashes, encrypted receipts and historical data.

### B11.6 — Release rehearsal and cutover

1. Deploy the release candidate to staging with production-like settings and a disposable Neon branch. Run migrations, API tests, concurrency tests and frontend browser E2E.
2. Rehearse the deployment runbook with a recent representative backup. Record migration duration, locking impact, verification queries and rollback or forward-fix decisions.
3. Define the production change window, approver, rollback owner and stop conditions. Check backups and database target before running migrations.
4. Apply migrations once through the deployment pipeline. Restart long-running services and verify readiness, permissions, queue processing and frontend connectivity.
5. Monitor after cutover. Roll back the application only when schema compatibility permits. Use the rehearsed recovery procedure for data changes.

## 3. Verification matrix

| Scenario | Expected outcome |
| --- | --- |
| Fresh PostgreSQL and upgrade migration | All migrations complete and constraints hold |
| Concurrent submissions at capacity | Accepted count never exceeds capacity |
| Duplicate submission after timeout | One response and stable reference |
| Anonymous small group and unauthorized admin | Response details remain inaccessible |
| Soft delete and retention expiry | Records and private files follow the agreed policy |
| Export overlaps purge or deletion | Purged data cannot be downloaded |
| Worker or storage failure | Retry is safe and failure is observable |
| Restore rehearsal | Database and required private objects recover within agreed objectives |
| Production configuration inspection | Debug off, TLS enabled, secrets protected, demo fixtures absent |

## 4. Release gate

- Require passing PostgreSQL and Neon staging tests, security and privacy review, and the browser acceptance matrix in PLAN-F-11.
- Require a successful backup restore and a documented migration and recovery runbook.
- Require monitoring and on-call ownership for the API, database, workers, scheduler, storage and Reverb.
- Record evidence, outstanding risks and explicit release approval in a timestamped audit. Keep production migration blocked until the responsible owners approve the gate.

## 5. Expected deliverables

- PostgreSQL CI job and Neon staging rehearsal results.
- Retention, storage and privacy fixes with regression tests.
- Deployment configuration checklist and operations runbook.
- Timestamped release audit and rollback or forward-fix procedure.
