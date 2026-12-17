# PLAN-B-01 — Core Laravel Foundation, Neon PostgreSQL, Middleware, Error Envelope & Privacy-Safe Logging

**Status:** Partially Scaffolded (`HealthController`, `routes/api.php`, `cors.php`, `database.php`, `bootstrap/app.php` JSON exception toggle exist; rate limiters, privacy-safe logging middleware, and standardized error envelope planned)  
**Target Phase:** Phase 0 → Phase 1 (Core API Infrastructure)  
**Dependencies:** Laravel 13, Neon PostgreSQL (`pgsql`), `PLAN-F-01.md`  
**References:** [`PLAN-B-00.md`](PLAN-B-00.md) | [`PLAN-F-01.md`](../frontend/PLAN-F-01.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§13, 15, 17

---

## 1. Module Goal & Boundaries

Establish the shared Laravel modular-monolith infrastructure, Neon PostgreSQL connectivity strategy, standardized JSON error envelope, CORS policy, tiered rate limiting, and privacy-conscious request logging so all domain modules inherit consistent security, resilience, and anonymity hygiene.

| In Scope | Out of Scope |
|---|---|
| Modular monolith skeleton (`app/Modules/*`, `Api/V1/*`) | Domain-specific models/tables (`PLAN-B-02`–`PLAN-B-10`) |
| Neon PostgreSQL pooled vs. direct connection & timeout tuning | Cryptographic E2EE payload logic (`PLAN-B-06`) |
| Standardized JSON exception & validation error envelope | Live WebSocket event broadcasting (`PLAN-B-09`) |
| Privacy-safe logging middleware (scrubs IP/UA/tokens on anonymous endpoints) | |
| Tiered `RateLimiter` profiles, Health check, Maintenance (`503`) format | |

---

## 2. Neon PostgreSQL Data & Infrastructure Strategy

| Concern | Configuration / Strategy | Notes |
|---|---|---|
| Primary Production DB | Neon PostgreSQL (`pgsql`), `DB_SSLMODE=require` | Uses `DATABASE_URL` or explicit host/port/db/user/pass |
| Pooled vs. Direct Connections | Runtime web/queue uses Neon `-pooler` endpoint; migrations use direct endpoint (`DB_DIRECT_URL`) | Avoids PgBouncer transaction-pooling conflicts with advisory locks during `artisan migrate` |
| Statement & Lock Timeouts | PostgreSQL `statement_timeout = 10000ms` (web), `lock_timeout = 3000ms` | Prevents slow queries or lock waits from exhausting PHP workers |
| Local / CI Fallback | SQLite (`database.sqlite` dev / `:memory:` PHPUnit) | PostgreSQL-only tests (`jsonb`, `FOR UPDATE`) tagged `@group pgsql` for Neon branch CI |
| Queue & Cache Drivers | `QUEUE_CONNECTION=database` (or Redis in scale-out), `CACHE_STORE=database` | Backed by `jobs`, `failed_jobs`, `cache` tables |
| Request ID Tracing | `AssignRequestId` middleware attaches UUIDv4 `X-Request-Id` header | Excluded from anonymous submission correlation logs |

### Mandatory Privacy-Safe Logging Invariant

- On routes tagged `anonymous.privacy` (`/api/v1/public/assessments/*/verify`, `/submit`, `/receipt`, `/public/live/*/submit`), `ScrubAnonymousRequestMetadata` middleware **must** prevent recording client IP addresses, `User-Agent`, `X-Forwarded-For`, cookies, or raw authorization/invitation headers into application logs, exception trackers, or `audit_logs`.

---

## 3. REST API Infrastructure Endpoints & Error Envelope

| Method | Path | Middleware | Purpose | Responses |
|---|---|---|---|---|
| `GET` | `/api/health` | None | Basic liveness check (implemented) | `200 { status, service, version, database, timestamp }` |
| `GET` | `/api/v1/health` | `throttle:public-read` | Versioned health check + optional `?deep=1` DB ping | `200` \| `503 { code: "service_unavailable", ... }` |
| `GET` | `/sanctum/csrf-cookie` | `web` | CSRF initialization for SPA | `204` |

### Standardized Error Envelope (`bootstrap/app.php`)

Every `4xx`/`5xx` JSON response under `api/*` conforms to:

```json
{
  "code": "validation_error",
  "message": "Human-readable safe summary.",
  "errors": { "field": ["Reason"] },
  "request_id": "uuid-v4",
  "retry_after": null
}
```

| HTTP Status | Canonical `code` | Trigger |
|---|---|---|
| `400` | `bad_request` | Malformed JSON body or missing required header |
| `401` | `unauthenticated` | Missing/expired Sanctum session or token |
| `403` | `forbidden` | RBAC Policy denial (never confirms existence of hidden resource) |
| `404` | `not_found` | Missing route or model (`ModelNotFoundException`) |
| `409` | `conflict` | Optimistic lock mismatch, duplicate key, or capacity full |
| `410` | `gone` | Expired/revoked invitation or expired export link |
| `419` | `csrf_mismatch` | Stale CSRF token (signals `PLAN-F-01` single auto-refresh) |
| `422` | `validation_error` | `FormRequest` validation failure |
| `423` | `privacy_suppressed` | Small-group privacy threshold withheld |
| `429` | `rate_limited` | Exceeded `RateLimiter`; populates `Retry-After` header & `retry_after` field |
| `500`/`503` | `server_error` / `service_unavailable` | Sanitized production message (stack traces suppressed when `APP_DEBUG=false`) |

---

## 4. Domain Services & Middleware Pipeline

1. **API Middleware Order:**
   - `TrustProxies` (for Vercel/hosting proxy HTTPS detection) → `HandleCors` (`config/cors.php`) → `AssignRequestId` → `ForceJsonResponse` → `ScrubAnonymousRequestMetadata` (on public anonymous routes) → `ThrottleRequests`.
2. **Tiered Rate Limiters (`AppServiceProvider`):**
   - `public-read`: `120 req/min` per IP (or session bucket) for reading assessment configs.
   - `public-submit`: `20 req/min` burst-tolerant bucket for submissions (tuned for NAT campus/conference Wi-Fi).
   - `auth`: `10 req/min` per IP+email key on `/login`, `/register`, `/password/forgot`.
   - `creator-api`: `180 req/min` per authenticated `user_id`.
   - `exports`: `10 req/hour` per creator for heavy PDF/XLSX jobs.
3. **Health Check Probe (`HealthController`):** Keeps `/api/health` fast and zero-DB by default; adds `?deep=1` running `DB::select('SELECT 1')` inside a `2s` timeout, returning `503` cleanly if Neon is unreachable.

---

## 5. Defensive Programming, Security & Concurrency Specification

1. **Production Exception Sanitization:** When `APP_DEBUG=false`, never expose SQL error strings, Neon hostnames, table names, or PHP file paths in JSON responses.
2. **Strict Payload Size Limits:** Enforce max JSON request body size (`1MB` for ordinary API routes; `2MB` for builder/template payloads) so oversized payloads fail fast before memory spikes.
3. **CORS Allowlist Hygiene:** Explicitly allow only configured `FRONTEND_URL` origins and local dev origins (`http://localhost:5173`, `http://127.0.0.1:5173`) with `supports_credentials: true`; never use wildcard `*` with credentials.
4. **Scheduled Queue & Maintenance Tasks:** Register Laravel Scheduler entrypoint (`routes/console.php`) for auto-open/close assessments, receipt TTL pruning, and expired export cleanup.

---

## 6. Target Laravel File & Module Map (`server/`)

```text
server/
├── app/
│   ├── Http/
│   │   ├── Controllers/Api/V1/HealthController.php  # Existing -> add ?deep=1 DB probe
│   │   └── Middleware/
│   │       ├── AssignRequestId.php                  # Planned UUIDv4 correlation ID
│   │       ├── ForceJsonResponse.php                # Planned JSON Accept enforcement on api/*
│   │       └── ScrubAnonymousRequestMetadata.php    # Planned IP/UA scrubber on anonymous routes
│   ├── Providers/AppServiceProvider.php             # RateLimiter definitions & DB strict mode
│   └── Support/ApiErrorRenderer.php                 # Standardized JSON exception mapper
├── bootstrap/app.php                                # Existing -> wire middleware & ApiErrorRenderer
├── config/
│   ├── cors.php                                     # Existing
│   └── database.php                                 # Existing -> add pgsql timeout options
└── tests/Feature/
    ├── HealthEndpointTest.php                       # Existing
    └── ApiErrorEnvelopeTest.php                     # Planned 404/422/429/500 format tests
```

---

## 7. Verification & Automated Test Matrix

1. **Health & Deep DB Probe:** `GET /api/v1/health` returns `200`; simulated DB outage on `?deep=1` returns `503` with `code: "service_unavailable"` and no stack trace.
2. **Standardized Error Envelope:** Trigger `404`, `422`, `429`, and unhandled `RuntimeException` with `APP_DEBUG=false` → verify all conform to `{ code, message, errors, request_id }` without leaking SQL or file paths.
3. **Privacy-Safe Logging Test:** Send `POST /api/v1/public/assessments/test/submit` with custom `X-Forwarded-For` and `User-Agent` → assert log context contains no IP or `User-Agent` string.
4. **CORS Origin Check:** Preflight `OPTIONS` from `FRONTEND_URL` returns `204` with exact `Access-Control-Allow-Origin`; unknown origin is not echoed.
