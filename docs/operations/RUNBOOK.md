# Operator runbook

Nothing is hosted yet. Commands marked "local" were run on a development machine; the rest still need a staging rehearsal.

## Health

| Check | Healthy |
|---|---|
| `GET /api/v1/health` | 200: the API process answers |
| `GET /api/v1/health?deep=1` | 200: it can also query the database. 503: it cannot |
| `php artisan queue:failed` | Empty. Failed jobs are kept for 7 days |
| `php artisan schedule:list` | `voxera:maintain` every minute |

## Symptoms

| Symptom | Likely cause | What to do |
|---|---|---|
| No verification, reset or receipt mail | Queue worker stopped, or the mail provider refuses | Check the worker and `queue:failed`, fix mail, then `php artisan queue:retry all` |
| Exports stay "queued" | No worker on the `exports` queue | Run `queue:work --queue=default,exports` |
| Assessments do not open or close on time, expired data stays | Scheduler stopped | Run `php artisan schedule:work`. It catches up on its next run |
| Live screens update slowly | Reverb down, or WebSockets blocked | Screens keep polling. Restart Reverb and check `REVERB_*` |
| Uploads fail above 2 MB | PHP upload limit | Use `server/docker/php.ini` or the flags in the server README |
| Everyone hits rate limits together | The API sees only the load balancer's address | Set `TRUSTED_PROXIES` |
| 500 after a configuration change | Cached configuration | `php artisan config:clear`, then `config:cache` |

Logs carry a `request_id`, which error responses also show. Ask a reporting user for it. Never add participant addresses or browser details to logs.

## Backup and restore

Rehearsed locally on PostgreSQL 17 with demo data: dump, restore into an empty database and compare row counts, about 5 seconds. Measure again with real volume.

```powershell
pg_dump -Fc -f voxera.dump $env:SOURCE_URL
```

```powershell
pg_restore --exit-on-error --no-owner -d $env:EMPTY_TARGET_URL voxera.dump
```

- Uploads and exports are not in the database. Back up the storage bucket (or `server/storage/app/private`) separately.
- Keep `APP_KEY` apart from the backups and restore it with them.
- A backup holds responses. Protect it like the database and delete it when the retention period of its data ends, or retention is not real.
- On Neon, point-in-time restore into a branch is the first choice. Set and record its history window.

## Releases

1. Back up, or note the restore point.
2. `php artisan migrate --force`, with the direct database connection.
3. Deploy the API, then restart the worker, scheduler and Reverb so they load the new code (`php artisan queue:restart`).
4. Deploy the client. Check health, sign in, publish and answer a test assessment.

To roll back, redeploy the previous release. Restore the database only if a migration damaged data, because a restore loses every answer since the backup.

## Incidents

- **Suspected exposure of responses:** close affected assessments, keep the logs, revoke database and storage credentials, record what was reachable and when, and get legal advice on notification duties.
- **Leaked `APP_KEY` or database password:** rotate it. Changing `APP_KEY` needs the old one listed in `APP_PREVIOUS_KEYS` until queued jobs and stored receipt addresses have expired.
- **Abusive survey:** an administrator suspends the creator, which closes their assessments and live sessions.
