# PLAN-F-06 — Accountless Participant Flow & Privacy-Preserving Submission

**Status:** Code Entry (`/participate`, `/a/:slug`) Scaffolded; Full Runner, Credential Verification, E2EE & Terminal States Planned  
**Target Phase:** Phase 1 (Core Accountless Flow) → Phase 2 (Unlinkable Credentials, E2EE & Email Receipts)  
**Dependencies:** `PLAN-F-01` (`MinimalParticipantShell`, `safeStorage`), `PLAN-F-05` (`QuestionTypeRegistry`), Laravel `/api/v1/public/assessments/*`  
**References:** [`PLAN-F-00.md`](PLAN-F-00.md) | [`PLAN-B-00.md`](../backend/PLAN-B-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§2.4, 3, 6.1, 8, 9, 10, 12 (FR-004, FR-007, FR-011–015, FR-018), 18

---

## 1. Module Goal & Boundaries

Deliver the mobile-first, accountless participant experience from opening an assessment link/QR code through privacy disclosure consent, optional eligibility credential verification, answering questions, client-side encryption, idempotent submission, confirmation, and optional isolated email receipt—plus **every** error, capacity, timing, and cryptographic fail-closed state.

| In Scope | Out of Scope |
|---|---|
| Code/slug lookup (`/participate`) | Creator assessment authoring (`PLAN-F-05.md`) |
| Intro, Privacy Mode & Consent Gate (`/a/:slug`) | Live synchronous poll host/projector (`PLAN-F-09.md`, though live mobile runner reuses question renderer) |
| Eligibility / Credential Verification (`/a/:slug/verify`) | Creator results decryption (`PLAN-F-08.md`) |
| Questionnaire Runner (`/a/:slug/take`), Review (`/a/:slug/review`), Confirmation (`/a/:slug/done`) | Backend atomic capacity locking & token cryptography (`PLAN-B-02`, `PLAN-B-03`) |
| All terminal/recovery screens (Not Open, Closed, Full, Duplicate, Revoked, Crypto Error) | |

---

## 2. Screen Inventory

| Route | Screen / View | Access / Roles | Shell | Primary Purpose |
|---|---|---|---|---|
| `/participate` | Assessment Code / Slug Entry | Public (No login) | `MinimalParticipantShell` | Enter slug/code or scan/paste link to open an assessment |
| `/a/:slug` | Assessment Intro & Privacy Consent Gate | Public (No login) | `MinimalParticipantShell` | Show title, instructions, explicit Privacy Mode disclosure, & consent checkbox |
| `/a/:slug/verify` | Eligibility / Credential Redemption | Restricted Participants | `MinimalParticipantShell` | Verify invitation code/credential and obtain unlinkable submission token |
| `/a/:slug/take` | Questionnaire Runner | Eligible Participant | `MinimalParticipantShell` | Mobile-first paginated/sectioned question answering with timer & validation |
| `/a/:slug/review` | Review Answers Screen | Eligible Participant | `MinimalParticipantShell` | Summarize answered/skipped required questions before final submit |
| Overlay / Step | Encrypting & Submitting State | Eligible Participant | Modal / Full-Card | Client-side Web Crypto encryption + idempotent POST submit |
| `/a/:slug/done` | Submission Confirmation & Optional Receipt | Submitted Participant | `MinimalParticipantShell` | Reference ID, optional isolated email receipt, optional local answer copy download |
| State View | **Not Open Yet** (`scheduled`) | Public | `MinimalParticipantShell` | Clear start date/time in participant's local timezone + countdown |
| State View | **Closed / Expired** | Public | `MinimalParticipantShell` | Explain assessment closed manually or past deadline |
| State View | **Capacity Reached (`409`)** | Public | `MinimalParticipantShell` | Explain response or participant limit reached atomically |
| State View | **Already Submitted / Duplicate (`409`)** | Returning Participant | `MinimalParticipantShell` | Confirm prior submission safely (e.g., after refresh/retry) without double counting |
| State View | **Invalid / Revoked Credential (`401`/`403`/`410`)** | Restricted Participant | `MinimalParticipantShell` | Clear rejection with option to re-enter code cleanly |
| State View | **Crypto Unavailable / Missing Key (Fail-Closed)** | E2EE Assessment | `MinimalParticipantShell` | Block submission rather than silently downgrading to plaintext |

---

## 3. Screen-by-Screen Specifications

### 3.1 Code / Slug Entry (`/participate`)

- Normalizes pasted full URLs (`https://.../a/cs401-eval` → `cs401-eval`), trims whitespace, rejects empty input, and checks availability via `GET /api/v1/public/assessments/{slug}` before navigating to `/a/:slug` (displaying inline error if `404` rather than leaving user stuck).

### 3.2 Intro & Privacy Disclosure Gate (`/a/:slug`)

- **Mandatory Disclosures (`PROJECT-SPECS.md` §3.1–3.4):**
  - **Identified:** Red/yellow notice clearly stating *"Your identity will be attached to your answers."* (If login or name/ID entry is required for identified mode, prompts cleanly here.)
  - **Anonymous with Visible Membership:** Clearly states *"The creator can see whether you submitted, but cannot connect your name/credential to your specific answers."*
  - **Fully Anonymous:** Clearly states *"No identity or account is attached to your submission."*
  - **Honest Free-Text Caution (when assessment includes Short/Long Answer or File Attachment):** *"Avoid writing names or identifying details inside open-ended answers or uploaded files."*
- **Action:** Mandatory `I understand and consent to participate` checkbox enables `Start Assessment` (or `Verify Eligibility` if restricted).

### 3.3 Eligibility / Credential Verification (`/a/:slug/verify` — Phase 2)

- Accepts invitation token (prefilled automatically if `?token=...` is in QR/URL, then **immediately stripped from browser URL history via `history.replaceState`** so referrer/bookmarks don't leak raw invite tokens).
- Calls `POST /api/v1/public/assessments/{slug}/verify` → receives a short-lived unlinkable one-time submission token stored **only in memory** (or `sessionStorage` scoped to the active tab for refresh resilience, cleared immediately on submission).

### 3.4 Questionnaire Runner (`/a/:slug/take`)

- **Mobile-First Design (`390px` primary target):**
  - Single section per view (or smooth step progression), `16px+` readable question text, `48px+` touch targets on radio/checkbox/scale buttons, clear `* Required` indicators.
  - **Optional Timer Bar:** Sticky compact timer chip; announces remaining time via `aria-live` at `5 min` and `1 min` remaining; on `00:00`, either auto-submits (if `allow_incomplete_submission`) or locks edits and directs to Submit/Expired view per assessment config.
  - **File Attachment Control:** Client-side check for allowed MIME type & size before upload; displays upload progress bar, `Cancel` (`AbortController`), and per-file retry on transient failure; warns if uploaded files may contain EXIF/author metadata.
  - **Local Progress Buffer:** Saves in-progress answers (and generated `Idempotency-Key` UUID) in `sessionStorage` (`voxera:take:${slug}`) so accidental mobile tab refresh does not wipe 15 minutes of answers (cleared immediately upon confirmed submission).

### 3.5 Review, Encrypt & Submit (`/a/:slug/review` → Submit)

- Lists every section and highlights any missed required questions (click jumps directly to that question).
- **Submit Sequence (Phase 2 E2EE + Phase 1 Integrity):**
  1. Generate or reuse deterministic `Idempotency-Key` UUID for this submission attempt.
  2. If assessment requires E2EE: verify `window.crypto?.subtle` exists and assessment `public_key` is valid; encrypt payload client-side using Web Crypto (`AES-256-GCM` + `X25519`/`HKDF`) into `{ ciphertext, iv, auth_tag, ephemeral_public_key, key_version }`. **If encryption fails or Web Crypto is unavailable, FAIL CLOSED—show blocking error and NEVER fall back to plaintext.**
  3. `POST /api/v1/public/assessments/{slug}/submit` with `Idempotency-Key` header.
  4. On success (`201` or `200` idempotent replay): keep answers in memory briefly ONLY if user wants to download their local plaintext receipt copy (Phase 2 strict E2EE), purge `sessionStorage` draft, and route to `/a/:slug/done`.

### 3.6 Confirmation & Optional Email Receipt (`/a/:slug/done`)

- Displays submission reference code and timestamp.
- **Optional Email Receipt Form (`PROJECT-SPECS.md` §9):**
  - Strictly optional (`Email is never required`).
  - Explicit disclosure: *"Your email is used only to deliver this confirmation and is never shown to the creator or linked to your stored answers."*
  - For strict E2EE assessments where the server cannot read answers, offers **Download Local Copy of My Answers (JSON/PDF)** generated entirely on the participant's device.

### 3.7 Complete UI State & Error Matrix

| Condition / HTTP Code | Detection | UI Presentation | Exact Recovery Action |
|---|---|---|---|
| Loading Assessment Config | `GET` in flight | Clean skeleton card inside `MinimalParticipantShell` | Wait |
| `404` Unknown Slug | API `404` | Friendly "Assessment not found — check your link or code" | Re-enter code at `/participate` |
| `scheduled` (Not Open Yet) | `starts_at > now` | Yellow card with local-timezone start time & live countdown | Return when open / auto-refresh at start time |
| `closed` / `expired` | `status === 'closed'` or `ends_at < now` | Clear "This assessment is closed" card | Contact organizer if needed |
| `409` Capacity Full | Submit or Verify `409` (`capacity_reached`) | Red/yellow card: "Response limit has been reached" | Cannot submit; return home |
| `409` Duplicate / Already Redeemed | Submit `409` (`already_submitted`) or idempotent `200` | Safe reassurance screen ("Your submission has already been recorded") | View reference / exit safely |
| `401`/`403`/`410` Bad/Revoked Invite | Verify fails | Clear message without leaking roster details | Re-enter invitation code |
| Network Dropped Mid-Submit | `fetch` error / timeout | Preserve all answers + `Idempotency-Key` in `sessionStorage`; show prominent `Retry Submission` card | Click `Retry Submission` (safe against duplicates) |
| Web Crypto Missing / Key Invalid | Client check on E2EE form | **Fail-closed** error card: "Secure encryption unavailable in this browser context" | Use HTTPS / modern browser; never sends plaintext |
| `422` Server Validation | Submit `422` | Jump back to flagged question with server validation error | Fix answer and resubmit |
| `429` Rate Limit | API `429` | Countdown banner (`Retry-After`) preserving answers | Wait countdown and retry |

---

## 4. Defensive Programming & Resilience Specification

1. **Idempotent Retry Safety:** Generate one `Idempotency-Key` (`crypto.randomUUID()`) when entering Review/Submit; reuse that **exact** key across retries for the same attempt so poor conference/campus Wi-Fi never creates duplicate submissions or falsely triggers duplicate errors on network replay.
2. **Fail-Closed Cryptography:** Never downgrade an E2EE assessment to unencrypted submission if `crypto.subtle` is undefined (e.g., insecure HTTP non-localhost) or if the assessment public key fails signature/format validation.
3. **Token Hygiene:** Immediately strip `?token=` or `?invite=` from `window.location` after reading it into component state; wipe `sessionStorage` drafts and unlinkable submission tokens immediately after confirmed submission.
4. **No Fingerprinting / No Tracking:** Never attempt device fingerprinting or IP lookups on the client (`PROJECT-SPECS.md` §8.4).
5. **Double-Submit Lock:** Lock Submit button and disable Back navigation edits while submission request is in flight.

---

## 5. Frontend ↔ Backend API Contract

| Endpoint | Method | Headers / Payload | Expected Response / Errors |
|---|---|---|---|
| `/api/v1/public/assessments/{slug}` | `GET` | — | `200` public config, privacy mode, sections/questions, public encryption key \| `404` \| `410` |
| `/api/v1/public/assessments/{slug}/verify` | `POST` | `{ credential_code }` | `200 { submission_token, expires_at }` \| `401`/`403`/`409`/`410` |
| `/api/v1/public/assessments/{slug}/submit` | `POST` | `Idempotency-Key`, optional `Authorization: Bearer <submission_token>`, `{ answers \| encrypted_payload }` | `201 { reference_code, submitted_at }` \| `200` replay \| `409` full/duplicate \| `422` \| `429` |
| `/api/v1/public/assessments/{slug}/receipt` | `POST` | `{ reference_code, email }` | `202` queued \| `422` \| `429` |

---

## 6. Target Component & File Map (`client/src/`)

```text
client/src/
├── components/participant/
│   ├── PrivacyDisclosureCard.jsx      # Mode-specific disclosure + free-text caution
│   ├── QuestionRenderer.jsx           # Renders all 14 question types cleanly on mobile/desktop
│   ├── AssessmentTimerBar.jsx         # Sticky timer + accessible alerts
│   ├── FileAttachmentInput.jsx        # MIME/size guard, upload progress, abort/retry
│   ├── EmailReceiptForm.jsx           # Optional isolated receipt request
│   └── ParticipantTerminalState.jsx   # Unified card for NotOpen/Closed/Full/Duplicate/CryptoError
├── pages/
│   ├── ParticipatePage.jsx            # Existing scaffold -> wire slug lookup
│   ├── AssessmentIntroPage.jsx        # /a/:slug
│   ├── AssessmentVerifyPage.jsx       # /a/:slug/verify
│   ├── AssessmentTakePage.jsx         # /a/:slug/take
│   ├── AssessmentReviewPage.jsx       # /a/:slug/review
│   └── AssessmentDonePage.jsx         # /a/:slug/done
├── services/
│   └── publicAssessmentService.js     # Public endpoints + Idempotency-Key helper
└── utils/
    └── clientCrypto.js                # Web Crypto AES-256-GCM + X25519 + HKDF wrapper (Phase 2)
```

---

## 7. E2E Verification & Acceptance Scenarios

1. **Full Accountless Happy Path:** Open `/participate` in fresh incognito session → enter slug → read disclosure & accept consent → answer required questions → review → submit → verify confirmation reference & optional email receipt request.
2. **Idempotent Retry Under Network Failure:** Disconnect network during Submit → click Submit → verify answers stay intact and `Retry` sends the identical `Idempotency-Key` once back online, recording exactly 1 submission.
3. **Capacity & Duplicate Rejection:** Submit when `response_capacity` is reached → verify `409` Capacity Reached screen renders cleanly; re-submit with redeemed one-time credential → verify `409` Duplicate screen without crashing.
4. **Fail-Closed Encryption Check:** Simulate `window.crypto.subtle` unavailable or invalid public key on an E2EE assessment → verify submission is blocked with fail-closed UI and zero plaintext network requests are sent.
5. **Mobile (`390×844`) Usability:** Complete all 14 question types at `390px` width with zero horizontal scrolling and clear keyboard/touch accessibility.
