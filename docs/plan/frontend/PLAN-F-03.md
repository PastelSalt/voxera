# PLAN-F-03 — Creator Authentication, Account Recovery & Security Onboarding

**Status:** Login (`/login`) and Register (`/register`) UI Scaffolds Exist; Sanctum Integration & Recovery Flows Planned  
**Target Phase:** Phase 1 (Auth) → Phase 2 (E2EE Key Onboarding)  
**Dependencies:** `PLAN-F-01` (`api.js`, `safeStorage.js`, `sanitizeRedirect.js`, `ToastProvider`), Laravel Sanctum `/api/v1/auth/*`  
**References:** [`PLAN-F-00.md`](PLAN-F-00.md) | [`PLAN-B-00.md`](../backend/PLAN-B-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§2.2, 10.3, 12 (FR-001)

---

## 1. Module Goal & Boundaries

Manage authenticated Creator, Organization Admin, and Platform Admin onboarding, sign-in, email verification, password reset, route protection, and Phase 2 client-side encryption key setup—while keeping participant flows strictly separate and accountless.

| In Scope | Out of Scope |
|---|---|
| Creator Sign In (`/login`), Register (`/register`) | Accountless participant access (`PLAN-F-06.md`) |
| Email Verification (`/verify-email`, `/verify-email/:token`) | Creator profile/session management after login (`PLAN-F-10.md`) |
| Forgot / Reset Password (`/forgot-password`, `/reset-password/:token`) | Key rotation & backup management in Settings (`PLAN-F-10.md`) |
| `AuthProvider` context, `ProtectedRoute`, `GuestOnlyRoute` | Backend password hashing & token issuance (`PLAN-B-01`) |
| Phase 2 Key Setup Wizard (`/onboarding/security`) | |

---

## 2. Screen Inventory

| Route | Screen / View | Access / Roles | Shell | Primary Purpose |
|---|---|---|---|---|
| `/login` | Creator Sign In | Guest Only | Standalone Auth Card | Authenticate creator and restore intended route |
| `/register` | Creator Sign Up | Guest Only | Standalone Auth Card | Create creator account with password policy feedback |
| `/verify-email` | Verification Pending Notice | Authenticated (Unverified) | Standalone Auth Card | Prompt user to verify email; resend verification with cooldown |
| `/verify-email/:token` | Email Verification Callback | Public / Creator | Standalone Auth Card | Verify token and show Success, Already Verified, or Expired state |
| `/forgot-password` | Forgot Password Request | Guest | Standalone Auth Card | Request password reset email without leaking account existence |
| `/reset-password/:token` | Reset Password Form | Guest (with token) | Standalone Auth Card | Set new password; handle expired/used token cleanly |
| `/onboarding/security` | Encryption Key Setup (Phase 2) | Authenticated Creator | Standalone Stepper Card | Generate X25519 keypair and force recovery backup confirmation |

---

## 3. Screen-by-Screen Specifications

### 3.1 Creator Sign In (`/login`)

- **Entry & Anatomy:** Centered rounded card (`24px`), `BrandLogo`, email + password fields (with Show/Hide password icon button with `aria-label`), `Remember this device` optional checkbox, `Forgot password?` link, primary red pill `Sign In`, and clear note: *"Participants do not need an account — Join an assessment here"* (`/participate`).
- **Validation Rules:** Valid email format required; non-empty password required before submit.
- **Post-Login Redirect:** Reads `?redirect=` via `sanitizeRedirect()`, defaulting to `/dashboard` (or `/verify-email` if unverified and verification is enforced).

### 3.2 Creator Sign Up (`/register`)

- **Fields:** Full Name (2–100 chars), Email, Password (min 10 chars, live checklist showing length, uppercase/lowercase, number/symbol strength bar in `#D32F2F` → `#F5B700` → `#2E7D32`), Confirm Password (must match), Terms & Privacy consent checkbox.
- **Server Error Mapping:** Maps Laravel `422` field errors directly onto `helperText` of the matching `TextField`.

### 3.3 Email Verification (`/verify-email` & `/verify-email/:token`)

- **Pending Screen:** Displays masked/registered email, `Resend Verification Email` pill with a `60s` countdown timer (persisted in `sessionStorage` so refresh doesn't bypass UI cooldown), and `Sign Out` option.
- **Callback Screen:** Immediately calls verification API on mount using `AbortController`:
  - **Loading:** Spinner + "Verifying your email address..."
  - **Success:** Green/yellow celebration pill + `Continue to Dashboard`.
  - **Expired / Invalid Token:** Clear recovery card with `Request New Verification Link`.

### 3.4 Forgot & Reset Password (`/forgot-password` & `/reset-password/:token`)

- **Enumeration Protection:** `/forgot-password` ALWAYS shows the same neutral confirmation ("If an account exists for that email, reset instructions have been sent") on `200`/`202`, preventing account discovery.
- **Reset Screen:** Reads `token` + `email` query param; validates password strength + confirmation match; on invalid/expired token (`400`/`410`/`422`), offers direct button to `/forgot-password` rather than leaving a broken form.

### 3.5 Creator Encryption Key Setup (`/onboarding/security` — Phase 2)

- **Purpose:** Required before a creator can publish an End-to-End Encrypted assessment (`PROJECT-SPECS.md` §10.3).
- **Flow:**
  1. Generate `X25519` keypair locally via Web Crypto API (`crypto.subtle`).
  2. Prompt creator to set a Key Passphrase (used to wrap private key before optional encrypted server escrow) **and** download/copy their Recovery Key File.
  3. **Hard Gate:** "I have safely stored my recovery key" checkbox + verification prompt (e.g., confirm last 4 chars of recovery code) before enabling `Complete Setup`—preventing silent permanent data loss.

### 3.6 UI State & Error Matrix

| Condition / HTTP Code | Screen(s) | UI Behavior | Exact Recovery Action |
|---|---|---|---|
| Submitting / In-Flight | All auth forms | Disable submit button, show inline spinner, lock inputs | Wait for response |
| `401 Invalid Credentials` | `/login` | Neutral top alert: "Email or password is incorrect" (never reveal which) | Re-enter credentials or click `Forgot password?` |
| `422 Validation Bag` | `/register`, `/reset-password` | Inline red `helperText` per field + focus first invalid field | Fix flagged fields and resubmit |
| `419 CSRF Mismatch` | All Sanctum forms | Auto-fetch `/sanctum/csrf-cookie` once & retry silently; if fails twice, prompt reload | Click `Reload & Try Again` |
| `423` / Account Locked | `/login` | Alert explaining temporary lock or disabled account | Contact support / wait lock duration |
| `429 Too Many Attempts` | `/login`, `/forgot-password`, `/verify-email` | Yellow/red countdown banner (`Try again in XXs`) disabling submit until `0` | Wait for countdown |
| `410` / Expired Token | `/verify-email/:token`, `/reset-password/:token` | Clear expired-link card | Request a new email link |
| Network / `5xx` Error | All auth forms | Preserve entered email (never clear form on network error; keep password or clear per policy) + `Retry` | Retry when connected |

---

## 4. Defensive Programming & Resilience Specification

1. **Auth Bootstrap Gate (`AuthProvider`):** On app boot, resolve `GET /api/v1/auth/me` once before rendering `ProtectedRoute` destinations (using a clean centered `BrandLogo` pulse—never flashing Dashboard then kicking user to `/login`). Public landing `/` renders immediately without blocking on this check.
2. **Multi-Tab Session Sync:** Broadcast `LOGIN` / `LOGOUT` events via `BroadcastChannel('voxera-auth')` (with `localStorage` `storage` event fallback) so signing out in Tab A immediately clears sensitive creator state and redirects Tab B away from protected routes.
3. **Never Persist Passwords:** Never store plaintext passwords or raw passphrases in `localStorage`, `sessionStorage`, or URL params.
4. **Password Manager & Autofill Support:** Use standard `autoComplete="email"`, `"current-password"`, `"new-password"`, and `"name"` attributes so browser password managers work reliably without validation false-negatives.
5. **Double-Submit & Enter-Key Guard:** Prevent duplicate `POST /login` or `POST /register` calls when pressing `Enter` repeatedly.

---

## 5. Frontend ↔ Backend API Contract

| Endpoint | Method | Request | Expected Response / Errors |
|---|---|---|---|
| `/api/v1/auth/register` | `POST` | `{ name, email, password, password_confirmation }` | `201 { user, token? }` \| `422` field errors \| `429` |
| `/api/v1/auth/login` | `POST` | `{ email, password, remember? }` | `200 { user, token? }` \| `401` \| `422` \| `429` |
| `/api/v1/auth/logout` | `POST` | Authenticated | `204` / `200` (always clear client state even if server returns `401`) |
| `/api/v1/auth/me` | `GET` | Authenticated | `200 { user, roles, email_verified_at, has_public_key }` \| `401` |
| `/api/v1/auth/email/resend` | `POST` | Authenticated | `202` \| `429` |
| `/api/v1/auth/email/verify/{token}` | `POST` | `{ token }` | `200` \| `400` / `410` |
| `/api/v1/auth/password/forgot` | `POST` | `{ email }` | `200` / `202` (generic message) \| `429` |
| `/api/v1/auth/password/reset` | `POST` | `{ token, email, password, password_confirmation }` | `200` \| `410` / `422` |

---

## 6. Target Component & File Map (`client/src/`)

```text
client/src/
├── context/
│   └── AuthContext.jsx                # Planned session state, multi-tab sync, logout cleanup
├── components/
│   ├── ProtectedRoute.jsx             # Planned auth + verified + role route guard
│   ├── GuestOnlyRoute.jsx             # Planned redirect away from /login if already signed in
│   └── PasswordStrengthMeter.jsx      # Planned accessible strength checklist
├── pages/
│   ├── LoginPage.jsx                  # Existing scaffold -> wire Sanctum login
│   ├── RegisterPage.jsx               # Existing scaffold -> wire registration + validation
│   ├── VerifyEmailPage.jsx            # Planned pending + token callback view
│   ├── ForgotPasswordPage.jsx         # Planned reset request view
│   ├── ResetPasswordPage.jsx          # Planned new password view
│   └── SecurityOnboardingPage.jsx     # Planned Phase 2 X25519 key setup & backup gate
└── services/
    └── authService.js                 # Planned auth API calls
```

---

## 7. E2E Verification & Acceptance Scenarios

1. **Happy Path Registration → Verification → Dashboard:** Register with valid inputs → reach `/verify-email` → click verification callback → land on `/dashboard` as authenticated creator.
2. **Invalid Login & Lockout Countdown:** Submit bad password → verify generic `401` message (no email/password distinction); simulate `429` with `Retry-After: 30` → verify submit button disables and counts down cleanly.
3. **Protected Route Redirect & Multi-Tab Logout:** Visit `/assessments` unauthenticated → redirect to `/login?redirect=%2Fassessments` → sign in → return to `/assessments`; log out in second tab → verify first tab locks/redirects immediately.
4. **Phase 2 Key Backup Gate:** Open `/onboarding/security` → verify `Complete Setup` remains disabled until recovery backup download/confirmation check is completed.
