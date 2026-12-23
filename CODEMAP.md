# Voxera Codebase Map

> Maintained index of the current implemented codebase. For planned modules and roadmap milestones, see [`docs/plan/frontend/PLAN-F-00.md`](docs/plan/frontend/PLAN-F-00.md) and [`docs/plan/backend/PLAN-B-00.md`](docs/plan/backend/PLAN-B-00.md).

## Repository Layout

### Backend API

- [API routes](server/routes/api.php) expose authentication, settings, assessments, participation, templates, results, live sessions and governance under /api/v1.
- [Controllers](server/app/Http/Controllers/Api/V1) hold the request handling; [middleware](server/app/Http/Middleware) limits payloads, strips metadata from anonymous requests and checks account state.
- [Assessment services](server/app/Modules/Assessments/Services) validate questions and answers, gate result release (ResultPrivacy), coarsen participation times (CoarseClock), score, audit and stop a creator's surveys. [Account export](server/app/Modules/Assessments/Services/AccountExport.php) builds the file a creator downloads from Settings: named columns only, no answers, no secrets.
- [Jobs](server/app/Jobs) send account mail and receipts, generate private reports and coalesce live broadcasts. [Scheduled maintenance](server/app/Console/Commands/MaintainVoxera.php) handles timers, expiry, retention and orphaned files.
- [Migrations](server/database/migrations) define the PostgreSQL-compatible schema. [Settings](server/config/voxera.php) cover the file disk, upload limits and trusted proxies.
- [Feature tests](server/tests/Feature) exercise the API with SQLite or PostgreSQL. [Concurrency tests](server/tests/Concurrency) run real parallel requests and need PostgreSQL.
- [Demo seeder](server/database/seeders/DemoDataSeeder.php) supplies local fixtures from the made-up [demo studies](server/database/seeders/DemoStudies.php), and [the HTTP smoke script](server/scripts/smoke-local.ps1) checks the seeded API.
- [Backend setup](server/README.md) covers running, settings and tests.

### Delivery and operations

- [CI](.github/workflows/ci.yml) checks the backend on SQLite and PostgreSQL, the client, and the browser journeys on every push.
- [Vercel config](vercel.json) serves the client and the API (from the [Dockerfile](server/Dockerfile)) and runs maintenance on a schedule; [the database script](scripts/connect-database.ps1) sets the production secrets. The [blueprint](render.yaml) for a worker, scheduler and Reverb elsewhere has not been tried.
- [Deployment checklist](docs/operations/DEPLOYMENT-CHECKLIST.md), [runbook](docs/operations/RUNBOOK.md), [threat model](docs/security/THREAT-MODEL.md) and [audits](docs/audits).
- [Production plan](docs/plan/PLAN-PRODUCTION-00.md) tracks what is left before release.
- [Product standards research](docs/research/PRODUCT-STANDARDS-2026-12-22.md) lists what the product should and should not contain, with sources. The [trust and builder plan](docs/plan/PLAN-TRUST-BUILDER-00.md) covers its first two phases.
- [Interface research](docs/research/UI-DESIGN-RESEARCH-2026-12-22.md) and the [redesign plan](docs/plan/PLAN-UI-REDESIGN-00.md), with static mockups in [`docs/design`](docs/design). Direction A ("Ballot") is built.
- [Showcase research](docs/research/PRODUCTION-SHOWCASE-RESEARCH-2026-12-22.md) and the [showcase plan](docs/plan/PLAN-SHOWCASE-00.md): phases M0, M1, M2 and M4 are built.
- [Notes for coding assistants](CLAUDE.md), including the maintenance-mode rules.
- [Contributing](CONTRIBUTING.md), [code of conduct](CODE_OF_CONDUCT.md) and the [issue and pull request templates](.github).
- [Pause notes](PAUSED.md): what is still running and what to do on return.
- [Security policy](SECURITY.md), [MIT licence](LICENSE) and the [README pictures](docs/images).

### Browser tests

- [Journeys](client/tests/journeys.spec.js), [accessibility and keyboard](client/tests/accessibility.spec.js), [encryption](client/tests/encryption.spec.js), [action feedback](client/tests/feedback.spec.js), [motion](client/tests/motion.spec.js), [icons](client/tests/icons.spec.js), [invitations](client/tests/invitation.spec.js), [the account export](client/tests/export.spec.js), [stated limits](client/tests/limits.spec.js), [sign-up without verification](client/tests/verification.spec.js), [the no-email notices](client/tests/notice.spec.js) and [the demo and first steps](client/tests/demo.spec.js) run against the [isolated API runner](client/scripts/e2e-api.mjs).
- [Bundle budget](client/scripts/check-bundle.mjs) fails a build whose first-load script passes 160 kB gzip.
- Unit tests (`npm run test:unit`) cover [labels, chart rows and answer text](client/tests/results.test.js), [answer checks and grid chart data](client/tests/answers.test.js), [builder rules](client/tests/builder.test.js), [participant steps](client/tests/steps.test.js), [dashboard groups](client/tests/dashboard.test.js), [colour contrast](client/tests/tokens.test.js), [page titles and link tags](client/tests/meta.test.js), [page loading and step direction](client/tests/transitions.test.js), [one press at a time](client/tests/working.test.js), [the sample survey](client/tests/sample.test.js), [invitation emails](client/tests/invitation.test.js) and [first steps](client/tests/firstRun.test.js), beside the crypto tests.
- [Screenshots](client/scripts/screenshots.mjs) (`npm run screenshots`, with the local app running) captures every screen at desktop and phone size and fails on layout faults.

### Client

```text
client/src/
├── App.jsx, main.jsx             # Routes and providers
├── tokens.js, theme.js           # Colours and their roles; the MUI theme built from them
├── pages/                        # One file per route
├── components/                   # Shells, guards, pickers, dialogs, shared layout (ui.jsx)
│   ├── analytics/                # Charts and the small-group notice
│   ├── builder/                  # Question blocks, their settings, "show only when" and scoring menus
│   └── participant/              # One-question-at-a-time steps, question renderer, "About your data" and states
├── context/, providers/          # Sign-in session and notifications
├── hooks/                        # API loading and live state (Reverb with polling fallback)
├── services/                     # API client, auth, assessments, drafts, participation, encryption
└── utils/                        # Safe storage, redirect check, export and download helpers
```

- [Shared layout](client/src/components/ui.jsx) (sheets, rows, figures, stamps, empty states, menus, dialogs, tabs) is what pages are built from. [Assessment tabs](client/src/components/AssessmentTabs.jsx) join the screens of one assessment.
- The signed-in pages share one [layout](client/src/components/CreatorLayout.jsx) that stays mounted: the top bar, menus and page transitions. [Top progress](client/src/components/TopProgress.jsx) shows while a page file loads ([page loads](client/src/services/pageLoads.js)).
- [Toasts](client/src/providers/ToastProvider.jsx) confirm actions, and [useWorking](client/src/hooks/useWorking.js) ignores a second press while one runs.
- [Demo page](client/src/pages/DemoPage.jsx) answers a [sample survey](client/src/services/sampleSurvey.js) with the real components and no server. [First steps](client/src/components/FirstRun.jsx) guides a new account ([rules](client/src/services/firstRun.js)).
- Three shells: [creator](client/src/components/CreatorShell.jsx) (the sheet each signed-in page is printed on), [participant](client/src/components/MinimalParticipantShell.jsx) (a stub that says who is asking and in which privacy mode) and [sign-in and error pages](client/src/components/AuthShell.jsx). Public pages use [PublicLayout](client/src/components/PublicLayout.jsx), whose [footer](client/src/components/PublicFooter.jsx) credits Moeko Works ([test](client/tests/maker.spec.js)).
- [Question steps](client/src/components/participant/QuestionSteps.jsx) shows one question per screen; [steps](client/src/services/steps.js) and [visibility](client/src/services/visibility.js) decide which. A grid stays on one screen.
- [Labels](client/src/services/labels.js) turns stored values into words; [results view](client/src/services/resultsView.js) builds the tally, chart rows, stacked grid data and answer text. [Grid chart](client/src/components/analytics/GridChart.jsx) draws a grid as one chart with a table view.
- [Dashboard groups](client/src/services/dashboard.js) sorts assessments into to publish, open and closed with results.
- [Builder question](client/src/components/builder/BuilderQuestion.jsx) is one question of the form: a block, or the open editor. Its settings sit in a side panel, or a bottom sheet on narrow screens.
- [Answer checks](client/src/services/answers.js) decide what counts as answered, including declined answers; [builder rules](client/src/services/builderRules.js) handle branching choices, tidying, writing hints and what is missing before publishing.
- [API client](client/src/services/api.js) and [auth context](client/src/context/AuthContext.jsx) manage bearer sessions.
- [Builder drafts](client/src/services/builderService.js) survive a crash in local storage. [Participation](client/src/services/publicAssessmentService.js) keeps answers and the retry key in the tab only.
- [Encryption](client/src/services/cryptoService.js) is behind `VITE_E2EE_ENABLED`. See the [protocol](docs/plan/frontend/PROTOCOL-F11.md).
- [Invitations](client/src/services/invitation.js) writes the `mailto:` message the creator sends from their own email app.
- [Operator contact](client/src/services/operator.js) comes from `VITE_OPERATOR_CONTACT`.

## Data flows

1. **Answering:** intro (consent) → code check when invited → answers kept in the tab → review → submit with an idempotency key. The response table holds no account, membership or invitation key.
2. **Results:** withheld until answering ends and the group is large enough → analytics, responses and attachments for the owner → queued export. Written answers and uploads wait for a second, higher group size.
3. **Live:** host opens a session → participants join by code → totals are shown after it closes.
