# Paused since 2026-12-23

Voxera is in maintenance mode, and work on it is paused for now. The code on `main` at the pause is `03ec81a`.

## Still running

- The live site, https://voxera-survey.vercel.app, with its Neon database. Its maintenance job runs every
  15 minutes. The older address, https://voxera-gilt.vercel.app, serves it too.
- Nothing on this computer: the local app was stopped.

## To do when you come back

- [ ] Add your contact to the legal pages: set `VITE_OPERATOR_CONTACT` on Vercel and redeploy. It will be public.
- [ ] Try the live site end to end: create an account, publish a survey and answer it. This has not been done.
- [ ] Read the section about limits in the legal pages. It was added after you accepted the wording.
- [ ] Decide about the history: 23 older commits carry an AI co-author line. Removing it means rewriting history
      and force-pushing a public repository.

## Known limits

- No email is sent, so a forgotten password cannot be reset.
- Anyone can sign up with someone else's email address. Do not trust an address when giving access to your work.
- Uploaded files and reports are kept on a temporary disk and can be lost.
- Vercel's free Hobby plan is for non-commercial use only.
- Pushing does not update the live site. Run `vercel deploy --prod` from the root.

## Upkeep and restarting

- About once a month, run `composer audit` in `server/` and `npm audit` in `client/`. Both were clean on 2026-12-23.
- Start the app on this computer with `pwsh -File scripts\start-local.ps1`. Ctrl+C stops it.
- When work starts again, delete this file and the lines that point to it.
