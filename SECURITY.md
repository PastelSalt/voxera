# Security

Voxera holds what people say when they believe it cannot be traced back to them, so reports about privacy matter as much as reports about access.

## Reporting a problem

Please do not open a public issue. Use **Report a vulnerability** under the repository's **Security** tab on GitHub, which sends the report privately to the maintainer.

Say what you did, what you saw, and what you expected. A way to reproduce it on a local copy helps most.

## What counts

- Anything that links an anonymous response to a person, an invitation or a device.
- Results or written answers shown before the release rules allow it.
- Reading or changing another creator's or organisation's data.
- Ordinary web security problems: sign-in, sessions, injection, file uploads.

## Testing

Test against your own local copy with the demo data ([GUIDE.md](GUIDE.md)). Do not test against an installation you do not run.

## What the design does and does not promise

Anonymous answers are stored without a link to who was invited. That is not a guarantee of anonymity: a small group, a distinctive writing style or details typed into an answer can still identify someone, and whoever runs a server controls what it logs. The [threat model](docs/security/THREAT-MODEL.md) says this in full.
