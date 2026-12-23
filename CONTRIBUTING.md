# Contributing to Voxera

Voxera is in maintenance mode: bug reports, bug fixes, security fixes and documentation fixes are welcome. New features are on hold, so open an issue before building one.

Report privacy or security problems privately, as [SECURITY.md](SECURITY.md) describes, not in a public issue.

## Set up

Follow the [quick start](README.md#quick-start), then the [developer guide](GUIDE.md) for details.

## Make a change

1. Branch from `main` as `<type>/<scope>/<description>`, for example `fix/client/receipt-form`.
2. Add a test that fails without your change.
3. Start commit messages with `feat:`, `fix:` or `docs:`.
4. Add an entry to [LOG.md](LOG.md), and update [CODEMAP.md](CODEMAP.md) if you added or moved files.

## Run the checks

```bash
cd server
php artisan test
vendor/bin/pint --test
```

```bash
cd client
npm run lint
npm run test:unit
npm run build
npm run check:bundle
npm run test:e2e
```

The same checks run on every pull request.

## Rules that protect participants

- Never link an anonymous response to a user, membership or invitation.
- Never log a participant's IP address or browser with an anonymous submission.
- Never claim "absolute anonymity" in the interface or the documents.
