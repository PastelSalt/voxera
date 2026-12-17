# PLAN-F-02 — Public Landing, Privacy Transparency & Help Pages

**Status:** Landing Page (`/`) Scaffolded; Transparency, Legal, and Help Pages Planned  
**Target Phase:** Phase 0 (Landing) → Phase 1–2 (Transparency & Help)  
**Dependencies:** `PLAN-F-01` (`PublicLayout`, `PublicNavbar`, `BrandLogo`, `theme.js`)  
**References:** [`PLAN-F-00.md`](PLAN-F-00.md) | [`PROJECT-SPECS.md`](../../../PROJECT-SPECS.md) §§1–3, 13, 21

---

## 1. Module Goal & Boundaries

Deliver Voxera's public-facing marketing, product explanation, honest privacy architecture documentation, legal notices, and creator/participant self-service help pages—converting visitors into Creators or guiding Participants directly to their assessment without requiring login.

| In Scope | Out of Scope |
|---|---|
| Public Landing Page (`/`) expanding the Phase 0 scaffold | Participant code submission & questionnaire runner (`PLAN-F-06.md`) |
| Privacy & Security Architecture page (`/privacy-architecture`) | Creator login/register form logic (`PLAN-F-03.md`) |
| Legal pages (`/privacy`, `/terms`) | Live session attendee hub (`/e/:eventSlug`, `PLAN-F-09.md`) |
| Help & Quick-Start Guide (`/help`) | Creator workspace dashboard (`PLAN-F-04.md`) |

---

## 2. Screen Inventory

| Route | Screen / View | Access / Roles | Shell | Primary Purpose |
|---|---|---|---|---|
| `/` | Landing Page | Public (Any visitor) | `PublicLayout` | Introduce Voxera, privacy modes, use cases, workflow, and direct CTAs |
| `/privacy-architecture` | Privacy & Security Architecture Explainer | Public (Any visitor) | `PublicLayout` | Explain separation of eligibility & responses, E2EE, and explicit non-guarantees |
| `/help` | Help & Quick-Start Guide | Public (Creators & Participants) | `PublicLayout` | Step-by-step instructions, troubleshooting, FAQ |
| `/privacy` | Privacy Policy | Public | `PublicLayout` | Data minimization, retention, and cookie/receipt disclosures |
| `/terms` | Terms of Service & Acceptable Use | Public | `PublicLayout` | Evaluation framework disclaimer (ISO non-certification), acceptable use |

---

## 3. Screen-by-Screen Specifications

### 3.1 Landing Page (`/`)

- **Entry & Anatomy:**
  1. `PublicNavbar` with anchor links (`#features`, `#privacy`, `#how-it-works`), `Participate`, `Sign In`, `Get Started`.
  2. **Hero Section:** Pill badge (`Privacy-First Assessment Infrastructure`), headline (`Every voice matters. Verify eligibility without exposing identity.`), dual pill CTAs (`Open Creator Workspace` / `Start Building` in `#D32F2F`, `Join an Assessment` in `#F5B700` with `#1F1A17` ink), plus live interactive Peer Evaluation Preview card.
  3. **Quick Code Shortcut (Enhancement):** Compact inline assessment code input on hero/secondary band allowing participants to jump straight to `/a/:slug`.
  4. **Capabilities Grid (`#features`):** 6 rounded white cards (`24px` radius, `#FFF1F1` / `#FFF9E6` icon wells).
  5. **Use-Case Switcher (Enhancement):** Rounded pill tabs (`Professor & Peer Reviews`, `Organizations & Audits`, `Live Classrooms & Events`, `Research Surveys`) swapping a concise example card without page reload.
  6. **Privacy Modes Comparison (`#privacy`):** 3 rounded cards (`Identified`, `Anonymous + Visible Membership` highlighted, `Fully Anonymous`) + mandatory **Honest Privacy Posture** callout banner.
  7. **Three-Step Workflow (`#how-it-works`)**, **FAQ Accordion**, **Red Gradient CTA Banner**, and **Footer** linking to `/privacy-architecture`, `/help`, `/privacy`, `/terms`.
- **Auth-Aware CTA Adaptation:** If a creator already has an active authenticated session (Phase 1+), `Sign In` / `Get Started` adapts cleanly to `Go to Dashboard` without flashing wrong buttons on SSR/hydration.

### 3.2 Privacy & Security Architecture Explainer (`/privacy-architecture`)

- **Purpose:** Fulfill `PROJECT-SPECS.md` §§3.4 & 10.5 by transparently explaining what Voxera guarantees and what it *does not* guarantee.
- **Sections:**
  - Side-by-side table of the 5 Privacy Guarantees (`Creator anonymity`, `Platform confidentiality`, `Response encryption`, `Unlinkability`, `Statistical privacy`).
  - Visual diagram (MUI card flow) showing **Eligibility / Membership Verification** separated from **Encrypted Response Storage**.
  - **Explicit Threat Model & Non-Guarantees Card** (`#FFF1F1` alert): clearly warns that network metadata, browser compromises, malicious participants, and identifiable free-text prose can still leak identity, and never claims "100% absolute anonymity".

### 3.3 Help & Quick-Start Guide (`/help`)

- **Anatomy:** Searchable/filterable FAQ accordion split into **For Participants** (how to join via link/QR, why no account is needed, what visible membership means, optional email receipts) and **For Creators** (picking a privacy mode, managing capacity limits, key backup rules).
- **Client-Side Search:** Instant filtering with a `Clear search` button and helpful empty-search state.

### 3.4 Legal Pages (`/privacy`, `/terms`)

- Clean single-column reading layout (`maxWidth="md"`) inside a rounded white paper container with sticky table of contents on desktop, last-updated date, and explicit notice that evaluation framework mappings (e.g., ISO-inspired templates) do not constitute formal certification or legal compliance proof (`PROJECT-SPECS.md` §5.3).

### 3.5 UI State & Error Matrix

| Condition | UI Behavior | Exact Recovery Action |
|---|---|---|
| Normal Static Load | Instant synchronous render (no blocking spinner) | Scroll or click any CTA |
| Invalid Hash Anchor (e.g. `/#unknown`) | Render `/` at top cleanly without crash | Scroll normally |
| `/help` Search Yields 0 Matches | Show friendly "No matching help topics" card | Click `Reset Search` pill |
| Font / SVG Asset Slow Load | System fallback font (`Inter`/`sans-serif`) + `BrandLogo` CSS fallback | Automatic swap when loaded |
| Auth Check Fails Silently on `/` | Default to unauthenticated CTAs (`Sign In`, `Get Started`) | User can still click `/login` or `/participate` |

---

## 4. Defensive Programming & Resilience Specification

1. **Zero Auth Blocking on Public Routes:** Public pages must never wait on or fail due to `/api/v1/auth/me` errors; if an optional session check fails or times out, silently render guest CTAs.
2. **Reduced Motion Respect:** Wrap card hover transitions and smooth scrolling in `@media (prefers-reduced-motion: reduce)` checks.
3. **Inline Code Jump Sanitization:** If a visitor types a full URL (`https://voxera.app/a/cs401`) or raw code (`cs401`) into a quick-join input, extract and sanitize the slug (`[a-zA-Z0-9_-]+`) before routing to `/a/:slug` rather than passing raw strings into the URL.
4. **Print & Zoom Readability:** Ensure legal and privacy architecture pages print cleanly (`@media print` hides navbar/footer CTAs) and remain legible at `75%` and `150%` browser zoom.

---

## 5. Frontend ↔ Backend API Contract

- **No mandatory API calls** for `/`, `/privacy-architecture`, `/help`, `/privacy`, or `/terms` (ensures instant first paint and zero backend single-point-of-failure for marketing/transparency info).
- Optional non-blocking check: if local auth hint exists, `PLAN-F-03` auth store indicates whether to show `Go to Dashboard` in `PublicNavbar`.

---

## 6. Target Component & File Map (`client/src/`)

```text
client/src/
├── components/
│   ├── PublicNavbar.jsx               # Existing (extend with active-link + optional auth-aware CTA)
│   └── PublicFooter.jsx               # Planned extracted footer shared across public pages
└── pages/
    ├── LandingPage.jsx                # Existing Phase 0 scaffold (expand with Use-Case tabs, FAQ, quick join)
    ├── PrivacyArchitecturePage.jsx    # Planned privacy guarantees & threat model explainer
    ├── HelpPage.jsx                   # Planned searchable creator/participant FAQ & guide
    ├── PrivacyPolicyPage.jsx          # Planned privacy policy view
    └── TermsPage.jsx                  # Planned terms & framework disclaimer view
```

---

## 7. E2E Verification & Acceptance Scenarios

1. **Landing Navigation & Anchor Flow:** Open `/` on desktop (`1440×900`) and phone (`390×844`) → click `#features`, `#privacy`, `#how-it-works`, mobile drawer links, and primary CTAs → verify smooth navigation and zero horizontal overflow.
2. **Quick Code Normalization:** Paste a full assessment URL or padded code with spaces into quick-join → verify clean redirect to `/a/:slug`.
3. **Help Search Empty & Reset:** Navigate to `/help`, enter `"zzzz"` → verify 0-match empty state → click `Reset Search` and confirm FAQ restores.
4. **Honest Privacy Copy Audit:** Verify `/`, `/privacy-architecture`, and `/privacy` never claim "absolute anonymity" and explicitly state small-group / free-text caveats.
