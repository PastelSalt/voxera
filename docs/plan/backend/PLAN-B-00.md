# PLAN-B-00 — Backend Master Plan (Voxera)

**Status:** Draft 1 (2026-12-17)  
**Stack:** Laravel (PHP 8.5 Modular Monolith) + Neon PostgreSQL + Laravel Sanctum  
**Source Blueprint:** [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md)

> **Architecture Decision:** `PROJECT-SPECS.md` §§14 & 16 originally proposed Node.js/Express and MongoDB. Voxera supersedes that choice with a **Laravel modular monolith** backed by **Neon PostgreSQL**, while preserving all privacy, unlinkability, capacity integrity, and modular separation requirements.

---

## 1. Architecture Overview (Modular Monolith)

The backend lives in `server/` as a single deployable Laravel application organized into clean logical domain modules under `server/app/Modules/`:

| Module | Directory | Responsibility |
|---|---|---|
| Auth & Identity | `app/Modules/Auth` | Creator registration, Sanctum token/session auth, RBAC policies (`platform_admin`, `org_admin`, `creator`) |
| Assessments | `app/Modules/Assessments` | Assessment CRUD, lifecycle state (`draft`, `scheduled`, `published`, `closed`, `archived`), availability windows, capacity limits |
| Participation | `app/Modules/Participation` | Accountless public lookup (`:slug`), eligibility checks, visible-membership status, one-time invitation credentials |
| Responses | `app/Modules/Responses` | Idempotent submission handling, atomic capacity enforcement, encrypted payload storage |
| Templates & Bank | `app/Modules/Templates` | Reusable question bank, template hierarchy, immutable template versioning (`v1.0`, `v1.1`, ...) |
| Analytics & Reports | `app/Modules/Analytics` | Aggregate statistics, small-group suppression guards, PDF/CSV/XLSX export jobs |
| Live & Events | `app/Modules/Events` | Multi-session events, live session activation/closure, real-time aggregate counters |

Core domain enums (`ParticipationMode`, `AssessmentStatus`) reside in `server/app/Enums/`, and API controllers are versioned under `server/app/Http/Controllers/Api/V1/`.

---

## 2. Neon PostgreSQL Strategy

1. **Connection & SSL:** Production and staging connect to Neon PostgreSQL (`pgsql` driver) with `DB_SSLMODE=require`. Local development defaults to SQLite (`server/database/database.sqlite`) until Neon credentials are configured in `server/.env`.
2. **Pooled vs. Direct URLs:**
   - Use Neon's **pooled** connection string (`-pooler`) for high-concurrency API traffic.
   - Use Neon's **direct** connection string for schema migrations (`php artisan migrate`) if session-level advisory locks are needed.
3. **PostgreSQL Capabilities Used:**
   - `uuid` primary keys for public-facing entities and unguessable tokens.
   - `jsonb` columns with GIN/targeted indexes for extensible question schemas, validation rules, conditional visibility, and encrypted payload metadata envelopes.
   - **ACID transactions + row locking (`lockForUpdate()`)** for atomic response-capacity and participant-capacity enforcement during concurrent event spikes.
4. **Neon Branching:** Use separate Neon branches for `main` (production), `dev` (integration), and feature previews.

---

## 3. Relational Data Model & Strict Privacy Separation

Adapted from `PROJECT-SPECS.md` §16 for PostgreSQL:

| Domain | Core Tables | Notes |
|---|---|---|
| Accounts & Orgs | `users`, `organizations`, `organization_members`, `personal_access_tokens` | Creator & admin accounts only; participants never require rows here |
| Templates & Questions | `templates`, `template_versions`, `question_bank`, `frameworks`, `framework_mappings` | `template_versions` are immutable snapshots referenced by assessments |
| Assessments | `assessments`, `assessment_configurations`, `assessment_sections`, `assessment_questions` | Separates reusable question definitions from per-assessment scoring/order |
| Eligibility & Membership | `assessment_memberships`, `invitation_credentials` | Tracks who is eligible and whether they have redeemed/submitted (`pending` / `submitted`) |
| Responses (Isolated) | `encrypted_responses`, `submission_receipts` | Stores ciphertext, encryption key version, and idempotency hash |
| Isolated Receipts | `receipt_delivery_records` | Decoupled email delivery queue/state with short retention; zero foreign key to `encrypted_responses` |
| Reporting & Events | `evaluation_results`, `reports`, `events`, `live_sessions`, `audit_logs` | Privacy-conscious audit logs (no raw participant IP/UA correlation on anonymous submissions) |

### Mandatory Data Separation Rules

1. **No direct identity-response foreign key:** `encrypted_responses` MUST NOT contain `user_id`, `membership_id`, or `invitation_credential_id` when `participation_mode` is `anonymous_visible_membership` or `fully_anonymous`.
2. **Two-phase credential redemption (Phase 2):** For `anonymous_visible_membership`, verifying eligibility marks the membership/credential redeemed and issues a blind/unlinkable one-time submission token; the response endpoint accepts only the unlinkable token without logging the caller's membership record.
3. **Receipt isolation:** Optional email receipt requests must not link an email address to stored answer contents.
4. **Small-group suppression:** Analytics endpoints withhold granular breakdowns below a configurable minimum response threshold (`min_group_size`, e.g., `< 5`).

---

## 4. Security, Encryption & API Standards

### 4.1 Encryption Envelope (Phase 2)

- Client encrypts response JSON with `AES-256-GCM` + `X25519`/`HKDF` before `POST /api/v1/public/assessments/{slug}/submit`.
- Server stores `{ ciphertext, iv, auth_tag, ephemeral_public_key, key_version, schema_version }` in `jsonb` and never receives plaintext answers in strict E2EE assessments.
- Key backup/recovery and rotation are explicitly modeled before enabling E2EE in production.

### 4.2 REST API v1 Namespace

| Group | Base Path | Planned Endpoints |
|---|---|---|
| Health | `/api/health`, `/api/v1/health` | `GET` service, version, active DB driver, UTC timestamp (**implemented**) |
| Auth | `/api/v1/auth/*` | `POST register`, `POST login`, `POST logout`, `GET me` |
| Assessments | `/api/v1/assessments/*` | `GET`, `POST`, `GET {id}`, `PATCH {id}`, `DELETE {id}`, `POST publish`, `POST close` |
| Questions | `/api/v1/questions/*` | `GET`, `POST`, `PATCH {id}`, `DELETE {id}` |
| Templates | `/api/v1/templates/*` | `GET`, `POST`, `GET {id}`, `POST {id}/versions`, `POST {id}/duplicate` |
| Participation (Public) | `/api/v1/public/assessments/{slug}/*` | `GET` config, `POST verify`, `POST submit`, `POST receipt` |
| Analytics & Exports | `/api/v1/assessments/{id}/*` | `GET analytics`, `GET reports`, `POST exports` |
| Events & Live | `/api/v1/events/*`, `/api/v1/sessions/*` | Event CRUD, session list/create, `activate`, `close` |

All API routes return standardized JSON errors (`400`/`401`/`403`/`404`/`409`/`422`/`429`) and validate inputs via Laravel `FormRequest` classes.

---

## 5. Hosting & Deployment Strategy

- **Frontend:** Hosted on **Vercel** (`client/dist` via root `vercel.json`).
- **Database:** Hosted on **Neon PostgreSQL** (`sslmode=require`).
- **Backend API (Laravel):**
  - Recommended: Persistent PHP/Laravel runtime (e.g., **Laravel Cloud**, **Render**, **Fly.io**, or **Railway**) to cleanly support database queues, scheduled jobs (email receipt pruning, assessment auto-closure), and Laravel Reverb/WebSockets for Phase 4 Live Mode.
  - Stateless REST routes (`CORS` configured via `FRONTEND_URL`) communicate directly with the Vercel frontend.

---

## 6. Modular E2E Plan Index (`PLAN-B-01` – `PLAN-B-11`)

Every backend module has its own compartmentalized E2E specification covering Neon PostgreSQL schemas, privacy invariants, REST API v1 contracts, transactional state machines, defensive concurrency/security guards, Laravel file maps, and PHPUnit verification tests:

| Plan ID | Module | Phase | Frontend Pair | Scope & Deliverables |
|---|---|---|---|---|
| [`PLAN-B-01`](PLAN-B-01.md) | Core Laravel Foundation, Neon PostgreSQL, Middleware & Error Envelope | Phase 0–1 | [`PLAN-F-01`](../frontend/PLAN-F-01.md) | Pooled vs. direct Neon config, standardized JSON error envelope, CORS, tiered rate limiters, privacy-safe IP/UA scrubbing middleware, health probe |
| [`PLAN-B-02`](PLAN-B-02.md) | Authentication, Sanctum Sessions/Tokens, Recovery & RBAC | Phase 1–2 | [`PLAN-F-03`](../frontend/PLAN-F-03.md) | Sanctum auth, `users`, anti-enumeration login/reset, session revocation, RBAC, Phase 2 `user_encryption_keys` escrow & non-destructive rotation |
| [`PLAN-B-03`](PLAN-B-03.md) | Assessment Lifecycle, Scheduling & Capacity Config | Phase 1–2 | [`PLAN-F-04`](../frontend/PLAN-F-04.md) | `assessments` & `assessment_configurations`, slug reservation, publish/close state machine, optimistic locking (`409`), scheduled open/close job |
| [`PLAN-B-04`](PLAN-B-04.md) | Questionnaire Builder Schema & Validation Engine | Phase 1 & 3 | [`PLAN-F-05`](../frontend/PLAN-F-05.md) | `question_bank`, sections/questions, extensible 14-type schema/answer validators, acyclic conditional DAG validator, EXIF-stripped attachments |
| [`PLAN-B-05`](PLAN-B-05.md) | Participation Eligibility, Visible Membership & Anonymous Credentials | Phase 2 | [`PLAN-F-04`](../frontend/PLAN-F-04.md) / [`PLAN-F-06`](../frontend/PLAN-F-06.md) | Roster/CSV import, atomic `participant_capacity`, HMAC-hashed credentials, two-phase redemption into unlinkable tokens (zero response FK) |
| [`PLAN-B-06`](PLAN-B-06.md) | Response Submission, Atomic Capacity, E2EE Storage & Isolated Receipts | Phase 1–2 | [`PLAN-F-06`](../frontend/PLAN-F-06.md) | `Idempotency-Key` deduplication, atomic SQL `response_capacity` increment, fail-closed E2EE envelope validation, isolated 24h-TTL email receipts |
| [`PLAN-B-07`](PLAN-B-07.md) | Templates & Immutable Version Snapshot Engine | Phase 3 | [`PLAN-F-07`](../frontend/PLAN-F-07.md) | `templates` & immutable `template_versions` (`v1.0`/`v1.1` `jsonb` snapshots), sanitized JSON import, version-pinned assessment cloning |
| [`PLAN-B-08`](PLAN-B-08.md) | Scoring Engine, Analytics, Small-Group Suppression & Exports | Phase 2–3 | [`PLAN-F-08`](../frontend/PLAN-F-08.md) | Weighted scoring, paginated E2EE bundle fetch, server-side small-group suppression (`423`), historical compare, CSV-safe async exports |
| [`PLAN-B-09`](PLAN-B-09.md) | Live Assessment Sessions, Event Mode & Broadcasting | Phase 4 | [`PLAN-F-09`](../frontend/PLAN-F-09.md) | `events` & `live_sessions`, 6-char code generator, coalesced/throttled Reverb broadcasts, `ETag` polling fallback, live small-group guard |
| [`PLAN-B-10`](PLAN-B-10.md) | Organizations, Frameworks, Platform Admin & Audit Logs | Phase 5 | [`PLAN-F-10`](../frontend/PLAN-F-10.md) | Organization RBAC with last-admin guard (`409`), evaluation frameworks, Platform Admin moderation, append-only `audit_logs` |
| [`PLAN-B-11`](PLAN-B-11.md) | Production Database Migration & Backend Release Readiness | Release gate | [`PLAN-F-11`](../frontend/PLAN-F-11.md) | PostgreSQL/Neon rehearsal, privacy and storage hardening, operations and recovery |

### 6.1 Global Defensive Backend Standards

- **Zero Identity–Response Correlation:** `encrypted_responses` and `unlinked_submission_tokens` never store `membership_id` or `invitation_credential_id`; `ScrubAnonymousRequestMetadata` strips IP/UA headers on anonymous public routes (`PLAN-B-01.md`).
- **Atomic Capacity & Idempotency:** All submission and credential redemptions execute inside bounded PostgreSQL transactions with row locks (`lockForUpdate()`) or single-statement conditional `UPDATE` + `Idempotency-Key` tracking (`PLAN-B-05.md`, `PLAN-B-06.md`).
- **Fail-Closed Defaults:** E2EE assessments reject plaintext submissions (`422`), anonymous small groups withhold breakdowns (`423`), and published template versions reject in-place mutation (`409`).

---

## 7. Verification Strategy

- Run PHPUnit/Laravel feature tests via `artisan test` (SQLite `:memory:` for fast CI, plus Neon branch integration checks for PostgreSQL-specific `jsonb` and `FOR UPDATE` locking behavior).
- Enforce `route:list --path=api` verification and strict privacy-separation assertions in tests (verifying anonymous response records never store participant identity keys).
