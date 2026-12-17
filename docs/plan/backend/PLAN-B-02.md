# PLAN-B-02 — Authentication, Sanctum Sessions/Tokens, Account Recovery & RBAC Policies

**Status:** Sanctum Package Installed (`v4.5.0`); Auth Schema, Endpoints, Recovery & Key Escrow Planned  
**Target Phase:** Phase 1 (Auth & RBAC) → Phase 2 (Creator Key Management)  
**Dependencies:** `PLAN-B-01`, `PLAN-F-03.md`, `PLAN-F-10.md`  
**References:** [`PLAN-B-00.md`](PLAN-B-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§2.1–2.3, 10.3, 12 (FR-001), 17

---

## 1. Module Goal & Boundaries

Manage authenticated Creator, Organization Admin, and Platform Admin identities via Laravel Sanctum, email verification, password recovery, active session revocation, role-based access control, and Phase 2 public-key/encrypted-backup storage—while ensuring **Participants remain completely accountless**.

| In Scope | Out of Scope |
|---|---|
| `users`, `password_reset_tokens`, `personal_access_tokens`, `user_encryption_keys` | Participant accounts (participants never have `users` rows) |
| `/api/v1/auth/*` (register, login, logout, me, email verify, password reset) | Organization-level roster permissions (`PLAN-B-10`) |
| `/api/v1/settings/profile`, `/sessions`, `/keys` | Platform Admin user suspension console (`PLAN-B-10`) |
| Base RBAC roles (`platform_admin`, `org_admin`, `creator`) & account status (`active`, `suspended`) | |

---

## 2. Neon PostgreSQL Data Model & Constraints

| Table | Key Columns (PostgreSQL Types) | Constraints & Indexes |
|---|---|---|
| `users` | `id` (`uuid` PK), `name` (`varchar(120)`), `email` (`citext` or lowercased `varchar(255)`), `password` (`varchar`), `role` (`varchar(32)` default `'creator'`), `status` (`varchar(24)` default `'active'`), `email_verified_at` (`timestamptz` nullable), `remember_token`, `timestamps` | `UNIQUE(email)` (case-insensitive via `LOWER(email)` unique index), `CHECK (role IN ('creator','org_admin','platform_admin'))` |
| `personal_access_tokens` | Sanctum standard (`tokenable_id` `uuid`, `name`, `token` `varchar(64)`, `abilities` `jsonb`, `last_used_at`, `expires_at`) | Indexed on `(tokenable_type, tokenable_id)` & `UNIQUE(token)` |
| `password_reset_tokens` | `email` (`varchar(255)` PK), `token` (`varchar(255)`), `created_at` (`timestamptz`) | Expires after `60` minutes; single-use |
| `user_encryption_keys` (Phase 2) | `id` (`uuid` PK), `user_id` (`uuid` FK → `users.id` cascade), `key_version` (`int`), `algorithm` (`varchar(32)` default `'X25519'`), `public_key_b64` (`text`), `fingerprint` (`varchar(64)`), `encrypted_private_key_blob` (`jsonb` nullable), `is_active` (`boolean`), `revoked_at` (`timestamptz` nullable), `created_at` | `UNIQUE(user_id, key_version)`, partial index on `(user_id) WHERE is_active = true` |

### Privacy & Security Invariants

1. **Server Never Holds Plaintext Private Keys:** `encrypted_private_key_blob` (if user opts into recovery escrow) is wrapped client-side with the creator's passphrase before upload; the server stores only opaque ciphertext + public key.
2. **Accountless Participation Boundary:** No table in `PLAN-B-05` or `PLAN-B-06` may require a `users.id` foreign key for anonymous participants.

---

## 3. REST API Endpoint Inventory & Contracts

| Method | Path | Middleware | Request Validation | Success / Error Matrix |
|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | `throttle:auth` | `name` (2–120), `email` (unique, RFC), `password` (`Password::min(10)->mixedCase()->numbers()->symbols()`, `confirmed`) | `201 { user, token? }` \| `422` \| `429` |
| `POST` | `/api/v1/auth/login` | `throttle:auth` | `email`, `password`, `remember` (`bool`), `device_name` | `200 { user, token? }` \| `401` \| `423` (suspended) \| `429` |
| `POST` | `/api/v1/auth/logout` | `auth:sanctum` | — | `204` \| `401` |
| `GET` | `/api/v1/auth/me` | `auth:sanctum` | — | `200 { user, roles, email_verified_at, has_public_key }` \| `401` |
| `POST` | `/api/v1/auth/email/resend` | `auth:sanctum`, `throttle:auth` | — | `202` \| `409` already verified \| `429` |
| `POST` | `/api/v1/auth/email/verify/{token}` | `throttle:auth` | Valid signed/hashed token | `200` \| `400`/`410` expired/invalid |
| `POST` | `/api/v1/auth/password/forgot` | `throttle:auth` | `email` | `202` (always neutral response) \| `429` |
| `POST` | `/api/v1/auth/password/reset` | `throttle:auth` | `token`, `email`, `password` (confirmed) | `200` \| `410` expired \| `422` |
| `PATCH` / `DELETE` | `/api/v1/settings/profile` | `auth:sanctum` | `name`, `email` (requires `current_password` if email changes or on `DELETE`) | `200`/`204` \| `403` wrong password \| `422` |
| `GET` / `DELETE` | `/api/v1/settings/sessions` | `auth:sanctum` | Optional `token_id` or `others_only=true` | `200`/`204` \| `404` |
| `GET` / `POST` | `/api/v1/settings/keys` | `auth:sanctum`, `verified` | `public_key_b64`, `fingerprint`, `encrypted_private_key_blob` | `201` (rotates previous `is_active` to `false` transactionally) \| `409` |

---

## 4. Domain Services & Workflows

1. **Sanctum Dual-Mode Support (Cookie SPA + Bearer Token):** Primary Vercel ↔ Laravel flow uses Sanctum personal access tokens (for clean cross-domain Vercel ↔ API hosting without third-party cookie issues) OR first-party stateful cookies when hosted on matching subdomains. `AuthService` supports clean token expiration (`expires_at`) and revocation.
2. **Non-Destructive Key Rotation (`KeyManagementService`):** On `POST /api/v1/settings/keys`, lock `user_encryption_keys` for `user_id`, increment `max(key_version) + 1`, set prior active key `is_active = false` (never deleting it so historical assessments remain decryptable), and insert new `is_active = true` row.
3. **Email Change Re-Verification:** Updating `email` sets `email_verified_at = null`, sends a fresh verification link, and records an audit event (`PLAN-B-10`).

---

## 5. Defensive Programming, Security & Concurrency Specification

1. **Anti-Enumeration & Timing Safety:**
   - `POST /login` runs `Hash::check()` against a dummy bcrypt hash even when `email` does not exist, returning identical `401` ("Invalid credentials") timing and copy.
   - `POST /password/forgot` always returns `202` with generic wording regardless of whether `email` is registered.
2. **Brute-Force & Lockout Defense:** Apply composite rate limiting (`email + ip`) on `login` and `password/reset` returning `429` with `Retry-After` header.
3. **Suspended Account Gate:** Reject login and revoke/block active Sanctum tokens immediately (`423` / `401`) if `users.status === 'suspended'`.
4. **Password Reset Token Invalidation:** Immediately delete/invalidate the reset token and revoke all existing `personal_access_tokens` upon successful password reset.
5. **Sensitive Mutation Re-Auth:** Require `current_password` validation (`current_password:sanctum`) before changing email, changing password, or deleting account.

---

## 6. Target Laravel File & Module Map (`server/`)

```text
server/app/
├── Http/Controllers/Api/V1/
│   ├── AuthController.php
│   └── SettingsController.php
└── Modules/Auth/
    ├── Models/
    │   ├── User.php
    │   └── UserEncryptionKey.php
    ├── Requests/
    │   ├── RegisterRequest.php
    │   ├── LoginRequest.php
    │   ├── ResetPasswordRequest.php
    │   └── StoreEncryptionKeyRequest.php
    ├── Services/
    │   ├── AuthService.php
    │   └── KeyManagementService.php
    └── Resources/
        └── UserResource.php
```

---

## 7. Verification & Automated Test Matrix

1. **Registration → Verification → Login → Me → Logout:** Full lifecycle passes; `POST /register` enforces password complexity and case-insensitive email uniqueness (`User@Test.com` vs `user@test.com`).
2. **Anti-Enumeration & Timing Parity:** `POST /login` with non-existent email and wrong password return identical `401` code/message; `POST /password/forgot` returns `202` for both registered and unregistered emails.
3. **Brute-Force Rate Limit:** Exceed auth attempt threshold → assert `429` with `Retry-After` header.
4. **Password Reset Revokes Tokens:** Reset password → assert old Sanctum token fails with `401`.
5. **Non-Destructive Key Rotation:** Store v1 key, rotate to v2 → assert v1 row remains preserved with `is_active = false` and v2 has `key_version = 2, is_active = true`.
