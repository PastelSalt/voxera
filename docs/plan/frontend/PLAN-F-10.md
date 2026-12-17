# PLAN-F-10 — Settings, Key Management, Organization, Frameworks & Platform Admin

**Status:** Planned  
**Target Phase:** Phase 2 (Key Management) → Phase 5 (Organizations, Evaluation Frameworks & Platform Administration)  
**Dependencies:** `PLAN-F-01` (`CreatorShell`, `ConfirmActionDialog`), `PLAN-F-03` (`AuthContext`, `ProtectedRoute`), Laravel `/api/v1/settings/*`, `/api/v1/organizations/*`, `/api/v1/frameworks/*`, `/api/v1/admin/*`  
**References:** [`PLAN-F-00.md`](PLAN-F-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§2.1, 2.3, 5.3, 10.3, 12 (FR-024, FR-025), 18

---

## 1. Module Goal & Boundaries

Provide account & security settings, Phase 2 creator encryption key lifecycle management (backup, rotation, revocation, recovery), Phase 5 organization & member administration, configurable evaluation framework mappings, and Platform Administrator governance tools—all enforcing strict confidentiality boundaries so administrative roles never bypass response encryption.

| In Scope | Out of Scope |
|---|---|
| Profile & Active Sessions Settings (`/settings/profile`, `/settings/security`) | Initial sign-up & onboarding wizard (`PLAN-F-03.md`) |
| Encryption Key Management (`/settings/keys`, Phase 2) | Participant assessment decryption (`PLAN-F-08.md`) |
| Organization Workspace (`/organization`) | Creating individual assessments (`PLAN-F-05.md`) |
| Evaluation Frameworks & Mappings (`/frameworks`) | Backend RBAC enforcement & audit storage (`PLAN-B-06`) |
| Platform Admin Console (`/admin/*` — role-gated `platform_admin`) | |

---

## 2. Screen Inventory

| Route | Screen / View | Access / Roles | Shell | Primary Purpose |
|---|---|---|---|---|
| `/settings/profile` | Profile & Account Settings | Authenticated User | `CreatorShell` | Edit name, change email (re-verify), password update, delete account |
| `/settings/keys` | Encryption Key Management (Phase 2) | Authenticated Creator | `CreatorShell` | View key fingerprint, download encrypted backup, rotate/revoke key, import recovery key |
| `/settings/sessions` | Active Devices & Tokens | Authenticated User | `CreatorShell` | List active Sanctum sessions/tokens and revoke compromised sessions |
| `/organization` | Organization Workspace | Org Member / Org Admin | `CreatorShell` | Manage org profile, invite/remove members, assign `Creator` / `Org Admin` roles, retention policies |
| `/frameworks` | Evaluation Frameworks | Authenticated Creator / Org Admin | `CreatorShell` | Browse frameworks (e.g. ISO-inspired templates), map questions to criteria & evidence |
| `/admin/overview` | Platform Admin Health & Policies | `platform_admin` only | `CreatorShell` (Admin section) | System health, retention defaults, global privacy policy settings |
| `/admin/users` | Registered Accounts Directory | `platform_admin` only | `CreatorShell` | Search, suspend/unsuspend, or review creator accounts |
| `/admin/abuse` | Abuse Reports Queue | `platform_admin` only | `CreatorShell` | Triage reported assessments (suspend link without inspecting E2EE responses) |
| `/admin/catalog` | Global Templates & Frameworks Admin | `platform_admin` only | `CreatorShell` | Publish/retire global templates and framework definitions |
| `/admin/audit-logs` | Security & Admin Audit Logs | `platform_admin` only | `CreatorShell` | Read-only searchable administrative audit trail |

---

## 3. Screen-by-Screen Specifications

### 3.1 Profile, Password & Active Sessions (`/settings/profile`, `/settings/sessions`)

- **Re-Auth Guard:** Changing email, password, or deleting an account requires entering the current password inside a confirmation modal.
- **Session Revocation:** Allows `Sign Out All Other Devices` cleanly without terminating the current active browser tab.

### 3.2 Encryption Key Management (`/settings/keys` — Phase 2)

- **Key Lifecycle Controls (`PROJECT-SPECS.md` §10.3):**
  - Display active Public Key Fingerprint (`SHA-256` short hex) and `Key Version` (`v1`, `v2`, ...).
  - **Backup & Recovery:** Re-download encrypted `.voxkey` backup bundle or test recovery passphrase against the stored wrapped key (`Verify Backup` check).
  - **Key Rotation:** Generates a new keypair for *future* assessments while keeping previous key versions clearly tagged for historical response decryption—with an explicit warning: *"Rotating does not re-encrypt old assessments; keep your v1 backup to read historical responses."*
  - **Lost-Key Notice:** Honest red alert explaining that if all backups of an old private key are lost, E2EE responses encrypted to that key are permanently unrecoverable.

### 3.3 Organization Workspace (`/organization` — Phase 5)

- **Confidentiality Boundary Banner (`PROJECT-SPECS.md` §2.3):** Prominently states: *"Organization Administrators manage membership and shared templates, and do NOT automatically gain access to confidential or encrypted assessment responses."*
- **Tabs:** `Members & Roles`, `Pending Invitations`, `Shared Templates`, `Retention & Policies`.
- **Self-Lockout Guard:** Prevent the last remaining `Org Admin` from demoting or removing themselves without first assigning another `Org Admin`.

### 3.4 Evaluation Frameworks (`/frameworks` — Phase 5)

- **Mandatory Compliance & Copyright Banner (`PROJECT-SPECS.md` §5.3):** Yellow callout clearly stating: *"Frameworks provide structured question-to-criteria mappings only. Voxera does not redistribute copyrighted standard text (e.g., ISO) and completing an assessment does not constitute proof of certification or regulatory compliance."*
- Allows creators to map Template/Assessment questions to custom criteria, evidence checkboxes, and scoring rules.

### 3.5 Platform Admin Console (`/admin/*` — Role-Gated `platform_admin`)

- **Confidentiality Rule (`PROJECT-SPECS.md` §2.1):** Admin views expose metadata, health metrics, abuse flags, and audit events—**never** plaintext or decrypted response payloads.
- **`/admin/abuse`:** Shows reported assessment slug, reason category, reporter notes, and actions (`Dismiss`, `Close Assessment`, `Suspend Creator`) with required audit-reason note (`min 10 chars`).
- **`/admin/audit-logs`:** Paginated, filterable by actor/action/date range, strictly read-only.

### 3.6 UI State & Error Matrix

| Condition / HTTP Code | Screen(s) | UI Behavior | Exact Recovery Action |
|---|---|---|---|
| Non-Admin Visits `/admin/*` | `/admin/*` | `RoleProtectedRoute` redirects to `/forbidden` (`403`) | Return to `/dashboard` |
| `403` / `401` on Re-Auth Prompt | Settings / Keys | Inline error inside re-auth modal ("Incorrect password") | Re-enter current password |
| `409` Last Org Admin Removal | `/organization` | Disabled button + tooltip + `409` fallback alert ("Assign another Org Admin first") | Promote another member first |
| Corrupt `.voxkey` Import | `/settings/keys` | Reject file locally with checksum/format error; keep existing active key untouched | Select valid backup file |
| `422` Validation Error | Profile / Org / Admin | Field-level errors preserved in modal/form | Correct input and resubmit |
| `5xx` / Offline | All | Preserve input state + `Retry` | Retry when connected |

---

## 4. Defensive Programming & Resilience Specification

1. **Dual-Layer RBAC Enforcement:** Client `RoleProtectedRoute` hides `/admin/*` navigation and blocks casual rendering for non-admins, while handling backend `403` responses gracefully as the authoritative enforcement layer.
2. **Irreversible Action Friction:** Key revocation, account deletion, and creator suspension require `ConfirmActionDialog` with current-password verification or typed confirmation + required reason text (`>= 10 chars`) for auditability.
3. **Non-Destructive Key Rotation:** Never overwrite or delete an older wrapped private key record during rotation; tag keys by `key_version` so historical assessments (`PLAN-F-08.md`) remain decryptable.
4. **Admin Navigation Isolation:** Platform Admin links appear in `CreatorShell` only when `user.roles.includes('platform_admin')`.

---

## 5. Frontend ↔ Backend API Contract

| Endpoint | Method | Purpose | Error / Edge Handling |
|---|---|---|---|
| `/api/v1/settings/profile` | `PATCH` / `DELETE` | Update profile or delete account (requires current password) | `403` wrong password, `422` |
| `/api/v1/settings/sessions` | `GET` / `DELETE` | List & revoke active Sanctum tokens/sessions | `401` |
| `/api/v1/settings/keys` | `GET` / `POST` | Store/rotate public key & encrypted private-key backup metadata | `409` version mismatch |
| `/api/v1/organizations/{id}/members` | `GET` / `POST` / `PATCH` / `DELETE` | Org roster & role management | `409` last admin guard |
| `/api/v1/frameworks` | `GET` / `POST` / `PATCH` | Configurable framework definitions & mappings | `422` |
| `/api/v1/admin/overview`, `/users`, `/abuse`, `/audit-logs` | `GET` / `POST` | Platform administration & read-only audit logs | `403` non-admin |

---

## 6. Target Component & File Map (`client/src/`)

```text
client/src/
├── components/
│   ├── RoleProtectedRoute.jsx         # RBAC guard (platform_admin, org_admin)
│   └── ReauthConfirmDialog.jsx        # Password re-verification modal for sensitive actions
├── pages/settings/
│   ├── ProfileSettingsPage.jsx        # /settings/profile
│   ├── KeyManagementPage.jsx          # /settings/keys
│   └── SessionsSettingsPage.jsx       # /settings/sessions
├── pages/organization/
│   └── OrganizationWorkspacePage.jsx  # /organization
├── pages/frameworks/
│   └── FrameworksPage.jsx             # /frameworks
└── pages/admin/
    ├── AdminOverviewPage.jsx          # /admin/overview
    ├── AdminUsersPage.jsx             # /admin/users
    ├── AdminAbuseQueuePage.jsx        # /admin/abuse
    ├── AdminCatalogPage.jsx           # /admin/catalog
    └── AdminAuditLogsPage.jsx         # /admin/audit-logs
```

---

## 7. E2E Verification & Acceptance Scenarios

1. **Admin RBAC Gate:** Sign in as standard `creator` and navigate directly to `/admin/users` → verify immediate `403` Forbidden view without leaking user records.
2. **Last Org Admin Protection:** In `/organization` with 1 `Org Admin`, attempt to demote or remove self → verify UI prevents lockout and handles backend `409` cleanly.
3. **Key Rotation & Historical Preservation:** Rotate encryption key from `v1` to `v2` → verify `v1` stays marked as archived/historical so old assessments remain decryptable while new assessments use `v2`.
4. **Framework Disclaimer Check:** Open `/frameworks` → verify copyright/non-certification disclaimer banner is clearly visible.
5. **Audit Log Read-Only & Confidentiality:** Inspect `/admin/audit-logs` and `/admin/abuse` → verify no encrypted response payloads or anonymous participant identities are exposed.
