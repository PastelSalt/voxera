# Voxera

**Every voice matters.**

Made by [Moeko Works](https://moekoworks.vercel.app).

**Status: maintenance mode.** Voxera is a prototype that now receives fixes and security updates only. The hosted copy at [voxera-survey.vercel.app](https://voxera-survey.vercel.app) sends no email, and uploaded files and reports there can be lost.

<a href="https://moekoworks.vercel.app"><img src="docs/images/moekoworks-logo.png" alt="Moeko Works" width="220"></a>

Voxera is a privacy-focused, modular assessment, evaluation, and surveying platform designed so creators can build and manage questionnaires while participants respond without creating accounts—and anonymous responses remain architecturally separated from participant eligibility records.

---

Voxera is for anyone who needs honest answers from a group they know: a class rating a course, visitors rating an open day, a team saying how the month went. People answer from a link or a code without an account, and the organiser reads totals, not names.

It is a working project that runs on your own computer. It has not been deployed for real use yet.

Creators invite people from their own email app: Voxera writes the message with the link and code, and sends no invitations itself. They can also download their account data as a file.

<p>
  <img src="docs/images/answering.gif" alt="A participant reads who is asking, answers a question, reviews it and sends it; a Sent stamp lands" width="312">
</p>

| Results, once a survey has closed | The creator's dashboard |
| --- | --- |
| ![Bar charts and a rating grid for a course review](docs/images/results-grid.png) | ![A list of surveys grouped into to publish, open now and closed](docs/images/dashboard.png) |

To try it without signing in, start the client and open `/demo`: a sample survey and sample results that need no server.

---

## How the anonymity works

In the two anonymous modes:

- **No name on an answer.** A response is stored without a user, invitation or roster entry. Invitation codes are kept only as hashes, and the single-use token that lets a code holder send is deleted when the answers are sent.
- **No time to match against.** Responses are dated to the day, and listed in random order.
- **No watching the totals move.** Results stay hidden until answering has closed.
- **No small crowds.** Totals appear only once a minimum number of people have answered (5 by default, never below 3), and written answers need more (10 by default).

This is not a promise that nobody can ever be recognised. A small group, a way of writing or a detail typed into an answer can point to someone, and whoever runs the server can see its database and logs. The [threat model](docs/security/THREAT-MODEL.md) lists what is and is not protected.

---

## Architecture

```mermaid
flowchart LR
  participant[Participant's phone or browser] --> client
  creator[Creator's browser] --> client
  client[React client<br>Vite, Material UI] -->|/api/v1| api[Laravel API]
  client <-.->|live sessions| reverb[Reverb<br>WebSocket server]
  api --> db[(PostgreSQL<br>SQLite locally)]
  api --> queue[Queue worker<br>reports and mail]
  api --> reverb
  queue --> db
  queue --> files[(File storage)]
  api --> files
```

---

## Tech Stack

- **Frontend:** React 19 + Vite + Material UI (`client/`, hosted on **Vercel**)
- **Backend:** Laravel PHP Modular Monolith + Sanctum (`server/`)
- **Database:** **Neon PostgreSQL** (`pgsql` with `sslmode=require`; SQLite fallback available for quick local bootstrap)
- **Visual Theme:** the Ballot design: ink and blue-violet on white, square-cornered controls, fonts served by the app (`client/src/tokens.js`, `client/src/theme.js`)

---

## Repository Structure

```text
voxera/
├── client/                     # React + Material UI frontend (Vite)
│   ├── public/                 # Static assets (icons and the shared-link image)
│   └── src/
│       ├── components/         # Shells, shared layout (ui.jsx), builder, participant, analytics
│       ├── pages/              # One file per screen, including DemoPage (/demo)
│       ├── services/           # API client wrapper (api.js)
│       ├── tokens.js           # Colours and their roles
│       └── theme.js            # MUI theme built from the tokens
├── server/                     # Laravel API modular monolith
│   ├── app/
│   │   ├── Enums/              # ParticipationMode, AssessmentStatus
│   │   ├── Http/Controllers/Api/V1/ # Versioned API controllers (HealthController)
│   │   └── Modules/            # Modular domain folders (Auth, Assessments, Participation, etc.)
│   ├── config/                 # Laravel config (database.php, cors.php)
│   └── routes/api.php          # /api/health & /api/v1/* routes
├── docs/
│   ├── audits/                 # Dated audit and requirement reports
│   ├── images/                 # Pictures used in this file
│   ├── operations/             # Deployment checklist and runbook
│   ├── security/               # Threat model
│   └── plan/                   # Production plan, frontend and backend plans
├── PROJECT-SPECS.md            # Original project specification & blueprint
├── CODEMAP.md                  # Maintained repository index
├── GUIDE.md                    # Local setup, Neon DB, and Vercel deployment guide
├── INSTRUCTIONS.md             # Repository conventions and privacy-by-design rules
├── LOG.md                      # Chronological development changelog
├── vercel.json                 # Vercel services: client, API and scheduled job
└── package.json                # Root frontend convenience scripts
```

---

## Quick Start

To run everything with demo data on Windows, after `composer install` in `server` and `npm ci` in `client`:

```powershell
pwsh -File scripts\start-local.ps1
```

Or start the parts yourself:

See [GUIDE.md](GUIDE.md) for full setup instructions (including Windows PowerShell & Laravel Herd notes).

1. **Frontend:**
   ```bash
   npm run install:client
   npm run dev:client
   ```
2. **Backend:**
   ```bash
   cd server
   php artisan migrate --seed
   php artisan serve
   ```
   See [server/README.md](server/README.md) for the demo accounts, uploads, the queue worker, scheduler and Reverb.
3. **Verify:**
   - Frontend: `http://localhost:5173`
   - API Health: `http://127.0.0.1:8000/api/v1/health`

---

## Documentation Index

- [Project Specification](PROJECT-SPECS.md)
- [Frontend Master Plan (PLAN-F-00)](docs/plan/frontend/PLAN-F-00.md)
- [Backend Master Plan (PLAN-B-00)](docs/plan/backend/PLAN-B-00.md)
- [Production Plan](docs/plan/PLAN-PRODUCTION-00.md)
- [Trust and Builder Plan](docs/plan/PLAN-TRUST-BUILDER-00.md)
- [Product Standards Research](docs/research/PRODUCT-STANDARDS-2026-12-22.md)
- [Requirement Check](docs/audits/REQUIREMENTS-2026-12-22-0901-PHT.md)
- [Audit Re-check](docs/audits/RECHECK-2026-12-22-0922-PHT.md)
- [Threat Model](docs/security/THREAT-MODEL.md)
- [Security Policy](SECURITY.md)
- [Showcase Plan](docs/plan/PLAN-SHOWCASE-00.md)
- [Deployment Checklist](docs/operations/DEPLOYMENT-CHECKLIST.md)
- [Runbook](docs/operations/RUNBOOK.md)
- [Developer Guide](GUIDE.md)
- [Codebase Map](CODEMAP.md)
- [Development Log](LOG.md)
- [Repository Instructions](INSTRUCTIONS.md)

---

## Licence

[MIT](LICENSE). The licence covers the code, not the Moeko Works name or logo.
