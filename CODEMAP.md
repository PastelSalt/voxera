# Voxera Codebase Map

> Maintained index of the current implemented codebase. For planned modules and roadmap milestones, see [`docs/plan/frontend/PLAN-F-00.md`](docs/plan/frontend/PLAN-F-00.md) and [`docs/plan/backend/PLAN-B-00.md`](docs/plan/backend/PLAN-B-00.md).

## Repository Layout

### Backend API

- [API routes](server/routes/api.php) expose authentication, settings, assessments, participation, templates, results, live sessions and governance under /api/v1.
- [Controllers](server/app/Http/Controllers/Api/V1) hold the request handling; [middleware](server/app/Http/Middleware) limits payloads, strips metadata from anonymous requests and checks account state.
- [Assessment services](server/app/Modules/Assessments/Services) validate questions and answers, gate result release (ResultPrivacy), coarsen participation times (CoarseClock), score, audit and stop a creator's surveys.
- [Jobs](server/app/Jobs) send account mail and receipts, generate private reports and coalesce live broadcasts. [Scheduled maintenance](server/app/Console/Commands/MaintainVoxera.php) handles timers, expiry, retention and orphaned files.
- [Migrations](server/database/migrations) define the PostgreSQL-compatible schema. [Settings](server/config/voxera.php) cover the file disk, upload limits and trusted proxies.
- [Feature tests](server/tests/Feature) exercise the API with SQLite or PostgreSQL. [Concurrency tests](server/tests/Concurrency) run real parallel requests and need PostgreSQL.
- [Demo seeder](server/database/seeders/DemoDataSeeder.php) supplies local fixtures, and [the HTTP smoke script](server/scripts/smoke-local.ps1) checks the seeded API.
- [Backend setup](server/README.md) covers running, settings and tests.

### Delivery and operations

- [CI](.github/workflows/ci.yml) checks the backend on SQLite and PostgreSQL, the client, and the browser journeys on every push.
- [Dockerfile](server/Dockerfile) and [blueprint](render.yaml) describe the hosted API, worker, scheduler and Reverb. Neither has been built or run.
- [Deployment checklist](docs/operations/DEPLOYMENT-CHECKLIST.md), [runbook](docs/operations/RUNBOOK.md), [threat model](docs/security/THREAT-MODEL.md) and [audits](docs/audits).
- [Production plan](docs/plan/PLAN-PRODUCTION-00.md) tracks what is left before release.
- [Product standards research](docs/research/PRODUCT-STANDARDS-2026-12-22.md) lists what the product should and should not contain, with sources. The [trust and builder plan](docs/plan/PLAN-TRUST-BUILDER-00.md) covers its first two phases.
- [Interface research](docs/research/UI-DESIGN-RESEARCH-2026-12-22.md) and the [redesign plan](docs/plan/PLAN-UI-REDESIGN-00.md), with static mockups in [`docs/design`](docs/design). Not built yet.

### Browser tests

- [Journeys](client/tests/journeys.spec.js), [accessibility and keyboard](client/tests/accessibility.spec.js) and [encryption](client/tests/encryption.spec.js) run against the [isolated API runner](client/scripts/e2e-api.mjs).
- [Bundle budget](client/scripts/check-bundle.mjs) fails a build whose first-load script passes 160 kB gzip.
- Unit tests (`npm run test:unit`) cover [labels, chart rows and answer text](client/tests/results.test.js), [answer checks](client/tests/answers.test.js) and [builder rules](client/tests/builder.test.js), beside the crypto tests.
- [Screenshots](client/scripts/screenshots.mjs) (`npm run screenshots`, with the local app running) captures every screen at desktop and phone size and fails on layout faults.

### Client

```text
client/src/
├── App.jsx, main.jsx, theme.js   # Routes, providers, theme
├── pages/                        # One file per route
├── components/                   # Shells, guards, pickers, dialogs, shared layout (ui.jsx)
│   ├── analytics/                # Charts and the small-group notice
│   ├── builder/                  # Question settings, "show only when" and scoring menus
│   └── participant/              # Question renderer, "About your data" and participant states
├── context/, providers/          # Sign-in session and notifications
├── hooks/                        # API loading and live state (Reverb with polling fallback)
├── services/                     # API client, auth, assessments, drafts, participation, encryption
└── utils/                        # Safe storage, redirect check, export and download helpers
```

- [Shared layout](client/src/components/ui.jsx) (page widths, cards, rows, empty states, menus, dialogs, tabs) is what pages are built from. [Assessment tabs](client/src/components/AssessmentTabs.jsx) join the screens of one assessment.
- [Labels](client/src/services/labels.js) turns stored values into words; [results view](client/src/services/resultsView.js) prepares chart rows and answer text.
- [Answer checks](client/src/services/answers.js) decide what counts as answered, including declined answers; [builder rules](client/src/services/builderRules.js) handle branching choices, tidying and writing hints.
- [API client](client/src/services/api.js) and [auth context](client/src/context/AuthContext.jsx) manage bearer sessions.
- [Builder drafts](client/src/services/builderService.js) survive a crash in local storage. [Participation](client/src/services/publicAssessmentService.js) keeps answers and the retry key in the tab only.
- [Encryption](client/src/services/cryptoService.js) is behind `VITE_E2EE_ENABLED`. See the [protocol](docs/plan/frontend/PROTOCOL-F11.md).
- [Operator contact](client/src/services/operator.js) comes from `VITE_OPERATOR_CONTACT`.

## Data flows

1. **Answering:** intro (consent) → code check when invited → answers kept in the tab → review → submit with an idempotency key. The response table holds no account, membership or invitation key.
2. **Results:** withheld until answering ends and the group is large enough → analytics, responses and attachments for the owner → queued export. Written answers and uploads wait for a second, higher group size.
3. **Live:** host opens a session → participants join by code → totals are shown after it closes.
