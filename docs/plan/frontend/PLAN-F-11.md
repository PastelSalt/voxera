# PLAN-F-11 — Production Frontend Integration & Release Readiness

**Status** — Local implementation verified, release gates pending

**Target** — Staging integration, security verification and production release

**Dependencies** — [PLAN-F-01](PLAN-F-01.md) through [PLAN-F-10](PLAN-F-10.md), [PLAN-B-11](../backend/PLAN-B-11.md)

**Evidence** — [F11 frontend audit](../../audits/FRONTEND-F11-AUDIT-2026-12-19-1851-PHT.md), [local backend audit](../../audits/BACKEND-AUDIT-2026-12-19-1750-PHT.md) and [project specifications](../../../PROJECT-SPECS.md)

The [release runbook](RELEASE-F11.md) records staging, security review and deployment gates. Local verification passed in Chromium and Firefox.

## 1. Goal and boundaries

Connect the React application to the deployed Laravel API and verify complete user journeys in staging. Preserve the accountless participant flow, privacy disclosures and the existing responsive design. Production release requires the backend gates in PLAN-B-11.

The current auth wrapper calls API routes, while several feature services still use browser-local fixtures. The current API helper sends cookies and the login response contains a token. The authentication transport therefore needs an explicit, tested contract.

| In scope | Outside this plan |
| --- | --- |
| API integration, browser security, E2EE, accessibility, E2E tests, Vercel configuration and release verification | New product features, visual redesign, database provisioning and server deployment |

## 2. Work sequence

### F11.1 — Contract and environment inventory

1. Inventory routes and services under client/src/services and map each operation to the actual API route, request fields, response fields and error codes.
2. Record mismatches with PLAN-B-11. Agree on authentication transport, key exchange, upload limits, pagination, timing and live event contracts before implementing dependent screens.
3. Define VITE_API_BASE_URL and Reverb public settings for local, preview, staging and production. Keep server secrets out of Vite variables and browser bundles.
4. Remove browser-local production data paths. Keep fixtures behind an explicit development or test adapter with no silent fallback when the API fails.

### F11.2 — Authentication and session lifecycle

1. Update api.js and AuthContext to use the chosen Sanctum transport consistently. For bearer tokens, attach the token to protected requests and document the storage and XSS trade-offs. For cookie sessions, implement the required stateful domains, CSRF initialization and credentialed CORS with the backend.
2. Handle login, registration, verification, password reset, logout, expiry, revocation and suspended accounts. Preserve safe redirect targets and synchronize session changes across tabs.
3. Distinguish authentication failures from network outages. Avoid retry loops and preserve form input on recoverable errors.
4. Keep access tokens and sensitive values out of URLs, logs, analytics and telemetry. Redact one-time verification and reset links and remove their tokens from browser history after use.

### F11.3 — Creator and participant workflows

1. Replace local assessment, builder, template, question-bank, settings, organization and admin service operations with API calls. Normalize identifiers, field names, version numbers and pagination.
2. Support draft save, version conflicts, publish readiness, scheduling, close, duplicate and delete confirmations. Reconcile server state after writes and preserve unsaved edits on conflicts.
3. Connect invitation issuance and verification, consent, answer validation, attachment upload, idempotent submission and optional receipt requests. Retain the same submission key on retries and show terminal states accurately.
   Verify identified-mode disclosures against the agreed backend identity behavior before enabling that mode in production.
4. Connect analytics, exports, report download and historical comparison. Enforce server-provided suppression and authorization states in the UI. Handle queued, failed and expired reports.
5. Connect live session state and Reverb private-channel authorization with ETag polling fallback. Reconnect with bounded backoff and preserve submission idempotency during outages.

### F11.4 — Encryption and recovery

1. Agree on a reviewed, versioned client/server protocol for X25519 key agreement, HKDF and AES-GCM. Include key versions, nonce generation, authenticated metadata, encoding and test vectors.
2. Implement key creation, encrypted backup, recovery verification and rotation. Keep unwrapped private keys and decrypted responses in memory only. Confirm old assessments remain decryptable with historical keys.
3. Encrypt before upload and fail closed when the browser or key is unsupported. Disable unsupported encrypted attachments with a clear explanation.
4. Verify tampered ciphertext, wrong keys, wrong versions, invalid backups and lost-key states. Obtain independent security review before enabling E2EE for production users.

### F11.5 — Privacy, accessibility and resilience

1. Review all disclosure and consent text with the backend privacy model. Explain limitations of free text, small groups and operational metadata.
2. Ensure suppressed results never render cached detail, exports or decrypted payloads. Clear sensitive state on logout and account changes.
3. Test keyboard navigation, focus restoration, screen-reader labels, error announcements and contrast across core flows. Check mobile, tablet and desktop layouts.
4. Add safe error reporting with request IDs and redaction. Avoid logging answers, tokens, private keys or receipt addresses.

### F11.6 — Staging and release

1. Configure Vercel preview and production environments, SPA rewrites, HTTPS API origins and WebSocket endpoints. Verify allowed origins and security headers with the backend.
2. Run browser E2E against a disposable staging database with creator, participant and admin personas. Include expired sessions, network interruption, permission failures and browser refresh.
3. Resolve font asset warnings and measure bundle performance. Set agreed performance budgets before enforcing release gates.
4. Document frontend rollback to a prior deployment and API compatibility expectations. Coordinate the release with the backend migration runbook.

## 3. Acceptance matrix

| Scenario | Expected outcome |
| --- | --- |
| Login, reload, logout and revoked token | Correct session state, no protected data after revocation |
| Draft edit conflicts with another tab | Server conflict shown and unsaved work recoverable |
| Restricted anonymous submission retried after timeout | One accepted response and stable receipt reference |
| E2EE browser lacks crypto or ciphertext is tampered with | Submission or decryption stops with a clear message |
| Old key backup after rotation | Historical response decrypts only with the matching key |
| Small group or unauthorized admin | No response details are rendered or cached |
| Live WebSocket disconnect | Polling resumes and state converges without duplicate submission |
| Preview and production SPA deep links | Correct route loads over HTTPS |

## 4. Verification and release gate

- Run frontend lint and build from client, followed by automated browser E2E against the staging API.
- Exercise supported browsers and viewport widths of 390, 768, 1366 and 1920 pixels.
- Verify no demo credentials, secrets, plaintext keys or responses appear in production bundles, storage or telemetry.
- Block release until critical journeys, encryption test vectors and backend release gates pass. Record results, exceptions and rollback ownership in a timestamped audit.
