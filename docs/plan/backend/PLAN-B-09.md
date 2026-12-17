# PLAN-B-09 — Live Assessment Sessions, Voxera Event Mode & High-Concurrency Broadcasting

**Status:** Planned  
**Target Phase:** Phase 4 (Synchronous Polling, QR Sessions & Event Mode)  
**Dependencies:** `PLAN-B-01`, `PLAN-B-03`, `PLAN-B-06`, Laravel Reverb (WebSockets), `PLAN-F-09.md`  
**References:** [`PLAN-B-00.md`](PLAN-B-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§6.2, 7, 12 (FR-021, FR-022), 16, 17

---

## 1. Module Goal & Boundaries

Support synchronous **Live Assessment Sessions** (access codes, real-time response counters, timers, presentation-friendly aggregates) and multi-session **Voxera Event Mode** (conferences, speaker/workshop tracks, event-wide hubs, high-concurrency submission surges, and throttled real-time broadcasting with HTTP polling fallback).

| In Scope | Out of Scope |
|---|---|
| `events` & `live_sessions` tables | Underlying assessment question authoring (`PLAN-B-04`) |
| `/api/v1/events/*`, `/api/v1/sessions/*`, `/api/v1/public/events/{slug}`, `/api/v1/public/live/{code}` | Deep post-event historical comparisons (`PLAN-B-08`) |
| Collision-resistant 6-char access code generator | Client offline queue implementation (`PLAN-F-09.md`) |
| Throttled Reverb WebSocket broadcasts + `ETag` polling fallback | |

---

## 2. Neon PostgreSQL Data Model & Constraints

| Table | Key Columns (PostgreSQL Types) | Constraints & Indexes |
|---|---|---|
| `events` | `id` (`uuid` PK), `creator_id` (`uuid` FK → `users.id`), `organization_id` (`uuid` nullable), `title` (`varchar(200)`), `slug` (`varchar(100)`), `description` (`text` nullable), `starts_at` (`timestamptz` nullable), `ends_at` (`timestamptz` nullable), `status` (`varchar(24)` `'draft' \| 'published' \| 'closed'`), `timestamps` | `UNIQUE(slug)`, `INDEX(creator_id, status)` |
| `live_sessions` | `id` (`uuid` PK), `assessment_id` (`uuid` FK → `assessments.id` cascade), `event_id` (`uuid` nullable FK → `events.id` nullOnDelete), `host_id` (`uuid` FK → `users.id`), `title` (`varchar(200)`), `speaker_or_track` (`varchar(160)` nullable), `access_code` (`varchar(8)`), `status` (`varchar(24)` `'waiting' \| 'active' \| 'paused' \| 'closed'`), `reveal_results` (`boolean` default `false`), `leaderboard_enabled` (`boolean` default `false`), `timer_ends_at` (`timestamptz` nullable), `activated_at` (`timestamptz` nullable), `closed_at` (`timestamptz` nullable), `timestamps` | `UNIQUE(access_code)` (active/waiting codes enforced unique), `INDEX(event_id, status)` |

---

## 3. REST API Endpoint Inventory & Contracts

| Method | Path | Middleware / Policy | Request Validation | Success / Error Matrix |
|---|---|---|---|---|
| `GET` / `POST` | `/api/v1/events` | `auth:sanctum` | `title`, `description`, `starts_at`, `ends_at` | `200` / `201` \| `422` |
| `GET` / `PATCH` | `/api/v1/events/{id}` | `auth:sanctum`, Policy `view`/`update` | Metadata & status | `200` \| `403` \| `404` |
| `GET` / `POST` | `/api/v1/events/{id}/sessions` | `auth:sanctum`, Policy `update` | `{ assessment_id, title, speaker_or_track, timer_seconds? }` | `200` / `201` (generates unique 6-char code) \| `422` |
| `POST` | `/api/v1/sessions/{id}/activate` | `auth:sanctum`, Policy `host` | Optional `timer_seconds` | `200` transitions `waiting \| paused` → `active` + syncs assessment `published` \| `409` |
| `POST` | `/api/v1/sessions/{id}/close` | `auth:sanctum`, Policy `host` | — | `200` → `closed` + broadcasts `SessionClosed` \| `409` |
| `GET` | `/api/v1/sessions/{id}/state` | `auth:sanctum`, Policy `host` | `If-None-Match` (`ETag`) | `200` / `304 Not Modified` (polling fallback for Host & Presentation Mode) |
| `GET` | `/api/v1/public/events/{slug}` | `throttle:public-read` | — | `200` event info + active/upcoming/closed session list (`access_code` only for active sessions) \| `404` |
| `GET` | `/api/v1/public/live/{code}` | `throttle:public-read` | Uppercased 6-char code | `200` live session state + assessment questions \| `404` \| `409` waiting/closed |
| `POST` | `/api/v1/public/live/{code}/submit` | `throttle:public-submit`, `anonymous.privacy` | `Idempotency-Key` + `ResponseSubmissionService` (`PLAN-B-06`) | `201`/`200` \| `409` closed/full \| `422` \| `429` |

---

## 4. Domain Services & Real-Time Architecture

1. **Collision-Resistant Code Generator (`LiveCodeGenerator`):** Generates 6-character uppercase codes from `23456789ABCDEFGHJKLMNPQRSTUVWXYZ` (omitting ambiguous `0/O/1/I/L`), retrying up to 5 times against `UNIQUE(access_code)`.
2. **Throttled / Coalesced Broadcasting (`LiveBroadcastThrottleService`):**
   - When 300 conference attendees submit within 2 seconds, emitting 300 full aggregate WebSocket broadcasts would saturate Reverb and Neon.
   - Instead, each submission sets a short atomic cache lock (`Cache::add("live:broadcast:{$sessionId}", 1, 1)`): if acquired, dispatch `BroadcastLiveSessionSnapshotJob` delayed `500ms`–`1s`, coalescing all submissions in that window into **1** aggregate query + broadcast!
3. **Live Small-Group Suppression:** Live broadcast payloads obey `SmallGroupPrivacyGuard` (`PLAN-B-08`)—if `accepted_responses_count < min_group_size` in anonymous modes, `BroadcastLiveSessionSnapshotJob` emits `accepted_responses_count` **only** and keeps `aggregates: null`.
4. **Scheduled Auto-Closure:** `SyncLiveSessionTimersCommand` closes sessions whose `timer_ends_at <= now()` and broadcasts `SessionClosed`.

---

## 5. Defensive Programming, Security & Concurrency Specification

1. **Unified Atomic Submission Path:** `POST /public/live/{code}/submit` delegates directly to `ResponseSubmissionService` (`PLAN-B-06`) so live events inherit full `Idempotency-Key` deduplication and atomic `response_capacity` enforcement.
2. **ETag Polling Fallback (`304 Not Modified`):** `GET /sessions/{id}/state` caches the serialized snapshot for `1s` and returns `304` when `ETag` matches, keeping polling fallback cheap when WebSockets are blocked by corporate/campus firewalls.
3. **Host Channel Authorization:** Reverb private channel `private-live-session.{sessionId}` authorizes only `host_id` or authorized org viewers—never exposing host controls or unrevealed results on public channels.

---

## 6. Target Laravel File & Module Map (`server/`)

```text
server/app/
├── Http/Controllers/Api/V1/
│   ├── EventController.php
│   ├── LiveSessionController.php
│   └── PublicLiveController.php
└── Modules/Events/
    ├── Console/SyncLiveSessionTimersCommand.php
    ├── Events/
    │   ├── LiveSessionUpdated.php
    │   └── LiveSessionClosed.php
    ├── Jobs/BroadcastLiveSessionSnapshotJob.php
    ├── Models/
    │   ├── Event.php
    │   └── LiveSession.php
    ├── Policies/EventPolicy.php
    └── Services/
        ├── LiveCodeGenerator.php
        └── LiveBroadcastThrottleService.php
```

---

## 7. Verification & Automated Test Matrix

1. **Event & Session Lifecycle:** Create Event → attach 2 sessions → `activate` Session A → fetch `/public/events/{slug}` → join via `/public/live/{code}` → submit with `Idempotency-Key` → `close` Session A.
2. **Broadcast Coalescing Under Burst:** Simulate 20 rapid submissions in 1s → assert broadcast job is coalesced rather than firing 20 redundant aggregate queries.
3. **Live Small-Group Guard:** Broadcast snapshot with 2 anonymous responses (`min_group_size = 5`) → assert `aggregates` is `null` in event payload while `accepted_responses_count === 2`.
4. **Polling Fallback ETag:** Call `GET /sessions/{id}/state` twice with `If-None-Match` → assert `304 Not Modified` when unchanged.
