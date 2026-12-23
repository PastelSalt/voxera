<div align="center">

<a href="https://voxera-survey.vercel.app/demo">
  <img src="docs/images/hero.png" alt="Voxera: charts of a closed course review on a computer, and a sample survey being answered on a phone" width="100%">
</a>

# Voxera

**Ask your group, without putting names on the answers.** 🗳️<br>
An open-source survey, feedback and assessment platform: no account to answer, and no results until it closes.

<sub>By <a href="https://moekoworks.vercel.app">Moeko Works</a></sub>

<br>

[![Try the demo](https://img.shields.io/badge/try%20the%20demo-no%20sign--up-2B3FC4?style=for-the-badge&logo=rocket&logoColor=white)](https://voxera-survey.vercel.app/demo)
[![Live site](https://img.shields.io/badge/live-voxera--survey.vercel.app-17204D?style=for-the-badge&logo=vercel&logoColor=white)](https://voxera-survey.vercel.app)
[![Status: maintenance mode](https://img.shields.io/badge/status-maintenance%20mode-FFD34D?style=for-the-badge)](#hosted-copy-and-your-own)

[![CI](https://github.com/PastelSalt/voxera/actions/workflows/ci.yml/badge.svg)](https://github.com/PastelSalt/voxera/actions/workflows/ci.yml)
[![Laravel 13](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)](https://laravel.com)
[![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![Material UI](https://img.shields.io/badge/Material%20UI-6-007FFF?logo=mui&logoColor=white)](https://mui.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)](https://neon.tech)
[![Tested with Playwright](https://img.shields.io/badge/tested%20with-Playwright-2EAD33)](#quality)
[![License: MIT](https://img.shields.io/badge/license-MIT-4c8a3f)](LICENSE)

[**Try the demo**](https://voxera-survey.vercel.app/demo) ·
[Features](#features) ·
[How anonymity works](#how-the-anonymity-works) ·
[Tech stack](#tech-stack) ·
[Run it locally](#run-it-locally) ·
[Contributing](#contributing)

</div>

---

## About

Some questions only get honest answers when nobody's name is attached: how a course went, what an event got wrong, how a team is really doing. Voxera is for asking a group you know. You write the questions, share a link or a short code, and read totals after answering has closed.

Hiding names is not enough on its own. A total that moves while you watch, a time stamp or a group of two can each point to the person who just answered. Voxera is built around closing those gaps, and around **saying plainly what it cannot protect**.

Its design, **"Ballot"**, treats every survey like a ballot paper: ink and blue-violet on white, square-cornered controls, one question at a time, and a tear-off stub at the top that always says **who is asking and in which privacy mode**. Send your answers and a *Sent* stamp lands on the page.

## Features

### For people answering

- 🔗 **Open and answer.** A link or a short code is enough: no account, no app, works on any phone.
- 🧾 **Know before you start.** Who is asking, how to contact them, what is kept, who sees it and for how long.
- ☝️ **One question at a time**, with a progress bar, a review screen before sending and a reference code after.
- 🙅 **Decline politely.** Creators can let people choose not to answer a question.
- ♿ **Keyboard and screen reader friendly**, and it respects the device's reduced-motion setting.

![Three phone screens: who is asking and what is kept, one question at a time, and reviewing answers before sending](docs/images/participant-journey.png)

<details>
<summary><b>▶️ Watch a survey being answered</b></summary>
<br>
<div align="center">
  <img src="docs/images/answering.gif" alt="A participant reads who is asking, answers a question, reviews it and sends it; a Sent stamp lands" width="312">
</div>
</details>

### For people asking

- 🧱 **Build forms with 17 question types:** single and multiple choice, ratings, Likert and linear scales, ranking, matrix, dates, times, numbers, written answers and file uploads.
- 🔀 **Branch and score.** Show a question only after certain answers, and give questions a weight in a score.
- 📊 **Read results as charts** with averages and tables, and compare runs made from the same template.
- ⬇️ **Export** to CSV, XLSX or PDF, with a codebook.
- ♻️ **Reuse** templates with versions and a question bank.
- 📣 **Share your way:** a link, a QR code, or an invitation written for your own email app.
- 🎤 **Run it live.** Put a join code on the screen for an audience, grouped under events.
- 🏢 **Work as a group** with organisations and members.
- 🔑 **Keep control:** sign out other devices, download your account data or delete the account.

### For administrators

- 🛡️ **Moderate** abuse reports and accounts.
- 📜 **Audit** what was done, in a log.
- 🧹 **Clean up automatically:** scheduled closing, expiry and deletion after the retention period a creator chooses.

| Build | Results |
| --- | --- |
| ![The form builder with a rating question and its settings](docs/images/builder.png) | ![Bar charts and a rating grid for a closed course review](docs/images/results-charts.png) |
| **Dashboard** | **Templates** |
| ![Surveys grouped into to publish, open now and closed](docs/images/dashboard.png) | ![A list of reusable templates with their versions](docs/images/templates.png) |

## How the anonymity works

| Mode | What the organiser can see |
| --- | --- |
| **Fully anonymous** | The answers and how many came in. No name, account or invitation is stored with them. |
| **Anonymous, visible membership** | Who has answered and who has not, but not which answers belong to whom. |

Identified surveys, where each answer carries a name, are not available yet.

In both modes:

- 🙈 **No name on an answer.** A response is stored without a user, invitation or roster entry. Invitation codes are kept only as hashes, and the single-use token that lets a code holder send is deleted when the answers are sent.
- 🕰️ **No time to match against.** Responses are dated to the day, and listed in random order.
- 🔒 **No watching the totals move.** Results stay hidden until answering has closed.
- 👥 **No small crowds.** Totals appear only once enough people have answered (5 by default, never below 3), and written answers need more (10 by default).

```mermaid
sequenceDiagram
  actor P as Participant
  participant B as Their browser
  participant A as Voxera API
  actor O as Organiser
  P->>B: Open link or enter code
  B->>A: Ask for the survey
  A-->>B: Questions, who is asking, what is kept
  P->>B: Answer (kept in this tab only)
  B->>A: Send once, with a retry key
  A->>A: Store without identity, dated to the day
  A-->>B: Reference code
  O->>A: Ask for results
  A-->>O: Nothing until closed and the group is large enough
```

> **This is not a promise that nobody can ever be recognised.** A small group, a way of writing or a detail typed into an answer can point to someone, and whoever runs the server can see its database and logs. The [threat model](docs/security/THREAT-MODEL.md) lists what is and is not protected.

## Tech stack

| Layer | Choice |
| --- | --- |
| Front end | [React 19](https://react.dev), [Vite](https://vite.dev), [Material UI](https://mui.com) with its own theme, [React Router](https://reactrouter.com) |
| Back end | [Laravel 13](https://laravel.com) modular monolith, [Sanctum](https://laravel.com/docs/sanctum) sign-in, queued reports, scheduled maintenance |
| Database | PostgreSQL ([Neon](https://neon.tech) when hosted), SQLite for local use |
| Real time | [Laravel Reverb](https://reverb.laravel.com), with polling when no WebSocket server is there |
| Safeguards | Rate limits, request metadata stripped from anonymous submissions, a strict Content Security Policy |
| Hosting | [Vercel](https://vercel.com) (region `sin1`): the client, the API from a [Dockerfile](server/Dockerfile) and a scheduled job |

```mermaid
flowchart LR
  participant([Participant]) --> client
  creator([Creator]) --> client
  client[React client] -->|/api/v1| api[Laravel API]
  client <-.->|live sessions| reverb[Reverb]
  api --> db[(PostgreSQL)]
  api --> queue[Queue worker]
  api --> reverb
  queue --> db
  queue --> files[(File storage)]
  api --> files
```

## Quality

Every push runs these checks in [CI](.github/workflows/ci.yml):

| Check | What it covers |
| --- | --- |
| 🧪 **API tests** | PHPUnit on SQLite and PostgreSQL, including real parallel requests |
| 🧭 **Browser journeys** | Playwright in Chromium and Firefox, from building a form to reading its results |
| ♿ **Accessibility** | Automated axe checks against WCAG 2.1 AA, and answering with the keyboard alone |
| 📦 **Speed budget** | The first-load script must stay under 160 kB gzipped |
| 🔎 **Hygiene** | Code style, lint, and `composer audit` and `npm audit` |

## Run it locally

**Requirements:** Node.js 24, PHP 8.4.1 or newer and Composer 2. No database server is needed: the local copy uses SQLite.

```bash
git clone https://github.com/PastelSalt/voxera.git
cd voxera
npm ci --prefix client
cd server
composer install
cp .env.example .env            # never commit this file
php artisan key:generate
cd ..
```

On Windows, one command starts the API, queue worker, scheduler, WebSocket server and web client with demo data:

```powershell
pwsh -File scripts\start-local.ps1
```

Then open `http://localhost:5173`. On other systems, or to start the parts yourself, follow the [developer guide](GUIDE.md).

<details>
<summary><b>All scripts</b></summary>

| Run in | Command | What it does |
| --- | --- | --- |
| `client/` | `npm run dev` | Start the web client |
| `client/` | `npm run build` | Build for production |
| `client/` | `npm run lint` | Check the code |
| `client/` | `npm run test:unit` | Unit tests |
| `client/` | `npm run test:e2e` | Browser tests |
| `client/` | `npm run check:bundle` | Speed budget, after a build |
| `client/` | `npm run screenshots` | Layout checks and pictures of every screen, with the local app running |
| `server/` | `php artisan test` | API tests |
| `server/` | `vendor/bin/pint --test` | Code style |

</details>

## Hosted copy and your own

The [hosted copy](https://voxera-survey.vercel.app) is a no-budget prototype. **Do not put anything sensitive or irreplaceable in it.**

| | Hosted copy | Your own installation |
| --- | --- | --- |
| Email (verification, password reset, receipts) | Not sent | Works once you set a mail service |
| Uploaded files and reports | Can be lost | Kept on the storage you set |
| Live sessions | Update by polling | Instant, with Reverb |

The [deployment checklist](docs/operations/DEPLOYMENT-CHECKLIST.md) lists what to settle before real use.

## Project structure

```text
client/    React web client: pages, components, services, theme, browser tests
server/    Laravel API: controllers, modules, jobs, migrations, tests
scripts/   Start everything locally, connect the production database
docs/      Threat model, runbook, plans, research, audits and pictures
```

| To learn about | Read |
| --- | --- |
| Setup and hosting | [Developer guide](GUIDE.md), [server notes](server/README.md) |
| Where things are in the code | [Codebase map](CODEMAP.md) |
| Privacy and security | [Threat model](docs/security/THREAT-MODEL.md), [security policy](SECURITY.md) |
| Running a copy | [Runbook](docs/operations/RUNBOOK.md), [deployment checklist](docs/operations/DEPLOYMENT-CHECKLIST.md) |
| How it was planned | [Specification](PROJECT-SPECS.md), [plans](docs/plan), [research](docs/research), [audits](docs/audits) |
| What changed | [Development log](LOG.md) |

## Contributing

Voxera is in maintenance mode: **bug reports and fixes are welcome**, and new features are on hold.

- **Fixes:** read [CONTRIBUTING.md](CONTRIBUTING.md), then [open an issue](https://github.com/PastelSalt/voxera/issues) or a pull request.
- **Privacy and security problems:** please report privately, see [SECURITY.md](SECURITY.md).
- **Like the idea?** A ⭐ helps other people find it.

## Credits

- Set in [Archivo](https://fonts.google.com/specimen/Archivo) and [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), served by the app itself.
- Made by [Moeko Works](https://moekoworks.vercel.app).

## Project details

| | |
| --- | --- |
| **Student** | Kyle Q. Zoleta |
| **Category** | Web application: surveys, feedback and assessments |
| **Role** | Solo developer: design, front end, back end, privacy design, testing and deployment |
| **Timeline** | December 2026 – present |
| **Status** | Maintenance mode, with a hosted prototype at <https://voxera-survey.vercel.app> |
| **Portfolio** | [Moeko Works](https://moekoworks.vercel.app) |

## License

The **source code** is released under the [MIT License](LICENSE). The licence does not cover the Moeko Works name or logo.

<div align="center">
<br>
<a href="https://moekoworks.vercel.app"><img src="docs/images/moekoworks-logo.png" alt="Moeko Works" width="220"></a>
<br><br>
<sub>🗳️</sub>
</div>
