# Voxera: trust and builder plan (Phases A and B)

Date: 2026-12-22 (UTC+8). Branch: `feat/trust/phase-a-b`.
Spec: [PRODUCT-STANDARDS-2026-12-22.md](../research/PRODUCT-STANDARDS-2026-12-22.md), proposed direction, rows A and B.

Breaking changes are allowed. Nothing is deployed or pushed. Only local databases are migrated.

## Phase A: trust

| Change | Rule |
|---|---|
| New settings `controller_name`, `controller_contact` | Publishing requires both, plus a consent notice and `retention_days`. After publishing they cannot be emptied. The name is fixed once someone has answered; the contact can be corrected. |
| Anonymity floor | `min_group_size` is at least 3, default 5. A migration raises lower values. |
| New setting `comment_min_group_size` | At least 3, default 10, never lowered after publishing. Until that many responses exist, written answers and uploads are withheld from the response list, exports and downloads. An encrypted assessment with written questions releases no rows until then, because the server cannot split a ciphertext. |
| Intro page | "About your data": who is asking, contact, how long answers are kept, when the organiser sees them, rights and the National Privacy Commission. |
| Privacy notice | Adds the organiser's role, rights under RA 10173 and how to complain. |
| Likert bug | The question bank stores likert choices as `scale_points`, and old `options` entries are still read. |

## Phase B: builder

| Change | Rule |
|---|---|
| Type `number` | `min`, `max`, `integer`. Results show the count and average only, so no single value is singled out. |
| Type `time` | `HH:MM`. |
| Type `matrix` (shown as "Grid") | `rows` (1 to 20) and `columns` (2 to 10). The answer is `{row: column}`. One radio group per row, so it works on a phone. A required grid needs every row. |
| Opt-out | `config_json.opt_out` is `dont_know` or `prefer_not`; the stored answer is `__opt_out__`. It satisfies "required", is counted separately, and is never scored or averaged. Not offered for confirmation boxes or uploads. In a grid it applies per row. |
| Menus | Branching ("Show this question only when…"), answer settings per type, and scoring points replace the two JSON boxes. |
| Writing hints | Two questions in one, leading wording, very long text, and asking for identifying details in an anonymous assessment. Hints never block saving or publishing. |
| Optional questions | Marked "(optional)"; the asterisk is removed. |

## Not included

Phases C to E, the template editor's JSON box, and the emptying of existing drafts' settings.

## Checks

PHP tests are written before each server rule. Then: Pint, `php artisan test` on SQLite and PostgreSQL, client lint, unit tests, build, bundle budget, Playwright, and a look at the new screens.
