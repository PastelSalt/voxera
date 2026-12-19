# Frontend API contract

The API base includes `/api`. Protected endpoints use the Sanctum bearer token returned by login or registration. Public requests omit the creator token. A participant submission token is sent only to the submission endpoint.

| Workflow | Endpoint and data |
| --- | --- |
| Authentication | POST /v1/auth/login or register returns user and token. GET /v1/auth/me validates the session. POST logout revokes the current token. |
| Account recovery | POST /v1/auth/email/verify/{token}, email/resend, password/forgot and password/reset. Reset requires token, email and confirmed password. |
| Assessment list | GET /v1/assessments accepts q, status, mode, sort and page. The response includes data, pagination and summary. |
| Draft | POST /v1/assessments accepts title, description, execution_mode and participation_mode. PATCH /v1/assessments/{id} requires version. PUT sections replaces sections using version and question IDs. Conflicts return 409. |
| Lifecycle | POST publish, close and duplicate under /v1/assessments/{id}. DELETE accepts confirm_title. |
| Eligibility | GET and POST memberships manage identifiers. POST invitations accepts count for fully anonymous codes. DELETE invitations accepts credential_id. Codes are returned once. |
| Participation | GET /v1/public/assessments/{slug} returns status, consent, sections and encryption metadata. POST verify accepts credential_code and returns submission_token. POST attachments uses multipart file, with a 10 MB server limit and image/PDF restrictions. |
| Submission | POST submit requires a UUID Idempotency-Key and optionally a submission bearer token. Send answers or encrypted_payload. A successful response returns reference_code. POST receipt accepts reference_code and email when enabled. |
| Results | GET analytics returns suppressed and e2ee_locked flags. GET responses is gated by server privacy rules. GET compare accepts compare_ids and requires shared template lineage. POST exports queues a format. GET reports and GET /v1/reports/{id}/download provide report status and download. |
| Library | /v1/templates supports creation, version snapshots and duplication. /v1/questions supports personal question definitions. Snapshots and JSON columns may arrive as JSON strings. |
| Live | /v1/events and event sessions manage sessions. GET /v1/sessions/{id}/state supports ETag. Private live-session.{id} uses /api/broadcasting/auth and session.snapshot events. Public live endpoints use the join code. |
| Governance | Settings exposes profile, sessions and encrypted key backups. Organization membership requires the organization ID. Frameworks and admin endpoints enforce server roles. |

## Known constraints

The current backend does not associate identified submissions with an authenticated respondent. The frontend blocks identified participation until B11 defines and implements that contract. Membership status is updated at credential redemption, so it should not be treated as proof of a submitted response.

The API does not list a user's organizations or all reports. Organization and assessment IDs can be entered where needed. The API does not expose a receipt-enabled flag in the public assessment response, so a receipt request can be rejected by the server.

Encrypted attachments and server-generated exports for encrypted assessments are unavailable. Browser key exchange is described in [PROTOCOL-F11.md](PROTOCOL-F11.md) and requires independent security review.
