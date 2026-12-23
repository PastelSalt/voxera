# Voxera

A privacy-focused survey platform: a Laravel 13 API in `server/` and a React 19 client in `client/`.
Read `README.md`, `CODEMAP.md` and `GUIDE.md` before changing anything; `server/CLAUDE.md` covers the server.

## Status: maintenance mode (since 2026-12-23)

A prototype run by one developer at no cost. Fix bugs and security issues and keep dependencies patched.
Add features only when asked.
Work is paused for now: read `PAUSED.md` first.

## Live site

- https://voxera-survey.vercel.app (Vercel, with a Neon database). Ask before any write to that database.
- Pushing does **not** deploy: Vercel is not connected to GitHub. Run `vercel deploy --prod` from the root,
  only when asked.
- No email is sent, by the owner's choice: `MAIL_MAILER=log` and `VOXERA_REQUIRE_EMAIL_VERIFICATION=false`.
- Uploaded files and reports are kept on a temporary disk and can be lost.
  `docs/operations/DEPLOYMENT-CHECKLIST.md` lists what is still open.

## Working here

- Keep `LOG.md` current, newest first, with UTC+8 times.
- Never link anonymous answers to a member or invitation, or log participants' IP address or browser.
- Never claim "absolute anonymity" in the interface or the documents.
- `.github/workflows/ci.yml` runs the checks on every push.
