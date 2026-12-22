# Repository Instructions

These instructions apply to all development work in the **Voxera** repository (human contributors and coding agents).

## Documentation Maintenance Rules

1. **Keep `LOG.md` current.** Record every significant action made in this codebase—file creation, configuration changes, dependency changes, validation commands, and outcomes—in reverse-chronological order (newest at top) with timestamps in `UTC+8` (PHT).
2. **Keep `CODEMAP.md` current.** Update it whenever repository structure, routes, modules, dependencies, or key data flows change. Describe the *implemented* codebase rather than unbuilt plans.
3. **Keep `README.md` and `GUIDE.md` accurate.** Update setup steps, scripts, stack details, and environment variables whenever they change.
4. **Keep planning docs under `docs/plan/` aligned.** Master plans (`PLAN-F-00.md`, `PLAN-B-00.md`) live under `docs/plan/frontend/` and `docs/plan/backend/`. Keep `PROJECT-SPECS.md` intact as the original product reference.

## Development & Privacy-by-Design Rules

- Inspect existing files before editing; reuse shared components under `client/src/components/` and domain modules under `server/app/Modules/`.
- **Strict Identity–Response Separation:** Never add direct foreign keys (`user_id`, `membership_id`, `invitation_credential_id`) onto anonymous response records, and never log participant IP/user-agent metadata alongside anonymous submissions.
- **Honest Privacy Disclosures:** Never advertise "absolute anonymity" in UI copy or documentation; accurately disclose what each mode protects.
- **UI Theme & Consistency:** Use the Ballot theme: colours and their roles are in `client/src/tokens.js`, component styles in `client/src/theme.js`. Ink `#17204D` text, blue-violet `#2B3FC4` for actions, 3–4px corners, Archivo headings and Atkinson Hyperlegible Next text served by the app. Red is for danger and status stamps, yellow for the current item. Any new colour pair goes into `client/tests/tokens.test.js`.
- **Protect Secrets:** Never commit `.env` files, database credentials, API keys, or Neon connection strings.
- **Validate Before Finishing:** Run the applicable frontend (`lint`, `build`) and backend (`artisan test`) checks after code changes and record results in `LOG.md`.

## Branching & Commit Conventions

- Branches: `<type>/<scope>/<short-description>` (e.g., `feat/frontend/landing-page`, `feat/backend/auth-sanctum`, `docs/plan/master-plans`).
- Commit prefixes: `feat`, `fix`, `update`, `style`, `refactor`, `test`, `docs`, `chore` with a clear summary (e.g., `feat(client): add red-yellow-white landing page scaffold`).
