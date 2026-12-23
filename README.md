# Voxera: anonymous surveys and feedback, open source

![Voxera: ask your group, without names on the answers](client/public/social.png)

[![CI](https://github.com/PastelSalt/voxera/actions/workflows/ci.yml/badge.svg)](https://github.com/PastelSalt/voxera/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2B3FC4.svg)](LICENSE)
![Laravel 13](https://img.shields.io/badge/Laravel-13-17204D.svg)
![React 19](https://img.shields.io/badge/React-19-17204D.svg)

**[Try the demo](https://voxera-survey.vercel.app/demo)** (no sign-up) · [Live site](https://voxera-survey.vercel.app) · [How anonymity works](#how-the-anonymity-works) · [Run it yourself](#quick-start)

Voxera is a survey, feedback and assessment platform for people who need honest answers from a group they know: a class rating a course, visitors rating an open day, a team saying how the month went. People answer from a link or a short code without making an account, and the organiser reads totals, not names.

> **Status: maintenance mode.** Voxera is a prototype that receives fixes and security updates only. The hosted copy sends no email, and uploaded files and reports there can be lost, so do not put anything sensitive or irreplaceable in it.

<p>
  <img src="docs/images/answering.gif" alt="A participant reads who is asking, answers a question, reviews it and sends it; a Sent stamp lands" width="312">
</p>

## Features

- **Three ways to take part:** identified, anonymous with visible membership, or fully anonymous.
- **No account to answer:** share a link or a short code.
- **17 question types:** choices, ratings, Likert and linear scales, ranking, matrix, dates, numbers, written answers and file attachments.
- **Results after closing:** nothing shows while people are still answering, or when too few have answered.
- **Charts and exports:** read results on screen or download them as CSV, XLSX or PDF.
- **Reuse:** templates and a question bank.
- **Groups:** organisations, events and live sessions.
- **Your data:** download your account data as a file, or delete the account.
- **Invitations from your own email app:** Voxera writes the message with the link and code, and you send it.

| Results, once a survey has closed | The creator's dashboard |
| --- | --- |
| ![Bar charts and a rating grid for a course review](docs/images/results-grid.png) | ![A list of surveys grouped into to publish, open now and closed](docs/images/dashboard.png) |

## How the anonymity works

In the two anonymous modes:

- **No name on an answer.** A response is stored without a user, invitation or roster entry. Invitation codes are kept only as hashes, and the single-use token that lets a code holder send is deleted when the answers are sent.
- **No time to match against.** Responses are dated to the day, and listed in random order.
- **No watching the totals move.** Results stay hidden until answering has closed.
- **No small crowds.** Totals appear only once a minimum number of people have answered (5 by default, never below 3), and written answers need more (10 by default).

This is not a promise that nobody can ever be recognised. A small group, a way of writing or a detail typed into an answer can point to someone, and whoever runs the server can see its database and logs. The [threat model](docs/security/THREAT-MODEL.md) lists what is and is not protected.

## Quick start

You need Node.js 24, PHP 8.4.1 or newer and Composer 2. No database server is needed: the local copy uses SQLite.

```bash
git clone https://github.com/PastelSalt/voxera.git
cd voxera
npm ci --prefix client
cd server
composer install
cp .env.example .env
php artisan key:generate
cd ..
```

On Windows, this starts the API, queue worker, scheduler, WebSocket server and web client with demo data:

```powershell
pwsh -File scripts\start-local.ps1
```

Then open `http://localhost:5173`. On other systems, or to start the parts yourself, follow the [developer guide](GUIDE.md). The guide also covers hosting on Vercel with a Neon PostgreSQL database.

## Built with

| Part | Technology |
| --- | --- |
| Web client (`client/`) | React 19, Vite, Material UI |
| API (`server/`) | Laravel 13 modular monolith, Sanctum |
| Database | PostgreSQL (SQLite locally) |
| Live sessions | Laravel Reverb |
| Tests | PHPUnit, Node test runner, Playwright |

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

## Documentation

| To learn about | Read |
| --- | --- |
| Setup and hosting | [Developer guide](GUIDE.md), [server notes](server/README.md) |
| Where things are in the code | [Codebase map](CODEMAP.md) |
| Privacy and security | [Threat model](docs/security/THREAT-MODEL.md), [security policy](SECURITY.md) |
| Running a copy | [Runbook](docs/operations/RUNBOOK.md), [deployment checklist](docs/operations/DEPLOYMENT-CHECKLIST.md) |
| How it was planned | [Specification](PROJECT-SPECS.md), [plans](docs/plan), [research](docs/research), [audits](docs/audits) |
| What changed | [Development log](LOG.md) |

## Contributing

Bug reports and fixes are welcome; new features are on hold while the project is in maintenance mode. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Report privacy or security problems privately, as the [security policy](SECURITY.md) describes.

If Voxera is useful to you, a star helps other people find it.

## Licence

[MIT](LICENSE). The licence covers the code, not the Moeko Works name or logo.

Made by [Moeko Works](https://moekoworks.vercel.app).

<a href="https://moekoworks.vercel.app"><img src="docs/images/moekoworks-logo.png" alt="Moeko Works" width="220"></a>
