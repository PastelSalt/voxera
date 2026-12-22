# Voxera threat model

Scope: the Laravel API, the React client, the database, queued jobs and private file storage. It describes what the anonymity controls stop, and what they do not. Update it when a control changes.

## What is protected

| Asset | Why it matters |
|---|---|
| Who gave which answer in an anonymous assessment | The central promise |
| Answer content and uploaded files | Often sensitive or identifying |
| Invitation codes and submission tokens | Allow answering as someone else |
| Creator accounts | Give access to results |

## Who might attack

| Actor | Has |
|---|---|
| Creator | Their own assessments, roster and results |
| Participant or outsider | Public links, codes, the public API |
| Platform administrator | Account and abuse tools, no route to creator results |
| Database or server operator | Every stored row, files, backups, logs and `APP_KEY` |

## Creator trying to link answers to people

| Route | Control |
|---|---|
| Watching totals change while people answer | Anonymous answers and totals are shown only after closing, and only above the minimum group size |
| Reopening after seeing results | A closed or ended assessment cannot have its dates changed |
| Matching a submission time with a roster change | Responses are dated to the day, the time is not shown or exported, and rows are listed in random order |
| Recording the moment a member verified | Verifying writes nothing to the code or roster; submitting records no time on them |
| Comparing answers in a small group | Minimum group size, default 5 |
| Changing consent or scoring after answers exist | Refused with 409 |

**Residual, disclosed:** a creator can lower the minimum to 3 before publishing, can recognise a writing style or a detail typed into an answer or file, and sees who has submitted when membership is tracked. A creator who issues codes outside the roster (fully anonymous with codes) knows who received which code but not which was redeemed for which answer.

## Database or server operator

The operator is **not** stopped from re-identifying people. The privacy notice says so.

| Route | State |
|---|---|
| Row order and transaction ids: PostgreSQL's `xmin` shows that a roster row changed in the same transaction as a response | Not mitigated. Removing it needs the two writes in separate, delayed transactions |
| Physical row order in heap files | Not mitigated |
| Backups and point-in-time recovery: two snapshots show which member and which response appeared between them | Not mitigated. Keep backup retention short and access restricted |
| Web server, proxy and hosting logs with IP address and time | The application does not log them; the host may. Disable or shorten host access logs |
| Rate-limit entries keyed by an HMAC of the IP address, expiring after a minute | Short-lived; needs `APP_KEY` to reverse |
| Queued jobs (receipt delivery, live updates) carry exact times until processed; `failed_jobs` keeps failed ones | Keep the queue worker running; prune failed jobs |
| Receipt email addresses | Encrypted, removed after sending or one day. They lead to a reference code, not to a response row |

## Participant or outsider

| Route | Control |
|---|---|
| Submitting twice, or past capacity | Row lock on the assessment, single-use token, idempotency key; tested with concurrent requests on PostgreSQL |
| Guessing invitation codes | 48 random characters, stored as an HMAC, rate limited |
| Submitting with another person's code | Possible if the code is shared; the creator can reissue until it is used |
| Reading an invitation email | The creator sends it from their own mail app, so the address and code sit in both mailboxes and either reader can answer in that person's place. Voxera cannot delete those copies |
| Using a stolen session to take the account export | It holds member lists and the creator's work, which the session could already read. No answers, passwords, code hashes or times of member changes; 10 an hour; written to the activity log |
| Uploading junk or malicious files | Token needed on invited assessments, type check, image re-encoding, size limit and quota, never executed, downloaded as an attachment |
| Filling storage on an open link | Rate limit and a quota per assessment. An attacker can still use up one assessment's quota |
| Identity in PDF metadata | Not stripped. The uploader is warned |

## Open items

- End-to-end encryption is off until independently reviewed. Public keys are served by the server, so an operator could substitute one.
- No independent penetration test or legal review has been done.
- Activity records are not deleted automatically.
