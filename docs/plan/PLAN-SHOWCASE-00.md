# Voxera showcase and production plan

Written 2026-12-22 (PHT). Status: **M0, M1, M2 and M4 built, local only.**

Evidence and sources: [research](../research/PRODUCTION-SHOWCASE-RESEARCH-2026-12-22.md). Release work that was already planned stays in [PLAN-PRODUCTION-00](PLAN-PRODUCTION-00.md); this plan points at it instead of repeating it.

## Goal

An app that feels alive and finished, can be shown to someone in two minutes, and has a clear path to real users. The Ballot design stays: this adds movement, icons and interaction to it.

## Decisions

| # | Decision | Recommendation | Other options |
| --- | --- | --- | --- |
| 1 | What can a visitor try? | **A demo at `/demo` that runs entirely in the browser** on sample data: answer a survey, then read sample results. No server, no accounts, no abuse risk | A hosted full demo with throwaway accounts (needs a paid or sleeping backend and clean-up jobs); screenshots and a GIF only |
| 2 | How is motion built? | **CSS plus React's `<ViewTransition>`** | An animation library (does not fit the 160 kB budget) |
| 3 | How far does motion go? | **Quiet everywhere, one memorable moment**: the "Sent" stamp landing on the finished ballot | Livelier throughout |
| 4 | Showcase first, or real users first? | **Showcase first**: M0, M1, M2, M4, then M3, then M5 and M6 | Real users first: M0, M5, M6, then the rest |

The plan assumes the recommendations.

**Status (December 22, 2026):** M0, M1, M2 and M4 are built on `feat/client/showcase`, local only. M4 still needs a licence chosen by the owner and the social image uploaded in the repository's settings. M3, M5 and M6 have not started.

## Rules for every phase

- First-load script stays within 160 kB gzip (150.6 kB today). No new UI, chart or animation library.
- Motion: about 100 ms for feedback, 200 to 300 ms for panels and pages, leaving faster than entering. Nothing loops.
- With reduced motion on, nothing moves, including view transitions.
- Every icon has a visible word beside it, except close, back and "more", which keep an accessible name.
- Success messages use `role="status"`. Colour and movement are never the only signal.
- Release, suppression and comment-threshold rules do not change. No "absolute anonymity" wording. No third-party requests.
- Browser tests run with reduced motion, so transitions cannot make them flaky; one test runs with motion on.
- Each phase: lint, unit tests, build, bundle check, browser tests, screenshots, one commit, log entry.

## Phases

### M0. Fix what is wrong (small)

| Task | Done when |
| --- | --- |
| A title per page ("Results, Seminar day feedback, Voxera") | Titles differ across pages; a test checks three |
| New favicon in the Ballot colours, plus an app icon for phones | No old colour left |
| Presentation screen uses the shipped font | No reference to a font that is not shipped |
| Description, theme colour and link-preview tags | A shared link shows a title, text and image (checked after deploy) |
| Remove "Report abuse" from a creator's own menu, or move it where it makes sense | Decided and tested |

### M1. Continuity and feedback (medium)

| Task | Done when |
| --- | --- |
| One shell for all signed-in pages, with pages inside it | The top bar stays put while content changes |
| Page and question transitions: short cross-fade; questions slide a little in the direction of travel | Back and Continue read as back and forward; still under reduced motion |
| A thin progress line when a page is slow to load | No dead click on a slow connection |
| Toasts for saved, copied, published, closed, duplicated, deleted | Every action that changes something says so once |
| Buttons show they are working and cannot be pressed twice | Save, publish, submit, export |
| Placeholders shaped like the page that is coming | No jump when data arrives |

### M2. Icons and the signature moment (medium)

| Where | Addition |
| --- | --- |
| Top bar sections and phone menu | One icon each, with the word |
| Question types (builder picker and blocks) | An icon per type, so a form can be scanned |
| Status and privacy mode | Icon inside the existing chip or stamp |
| Buttons | Only the main ones: create, publish, share, copy, export, delete |
| Empty screens | An icon, one sentence on what will appear, one button |
| Finish screen | The stub tears off and the "Sent" stamp lands, once |
| Answer rows | The chosen row fills and its mark draws in |
| Results | Bars grow once when first seen; grid segments follow |
| Progress | The bar moves smoothly between "Question N of M" |

*Done when:* screenshots show each, the accessibility scan is clean, and reduced motion shows the end state at once.

### M3. More to do with it (large)

| Area | Addition | Done when |
| --- | --- | --- |
| Answering | Number keys pick a choice; Enter continues | Works by keyboard; never triggers inside a text box |
| Builder | A picker of question types with icons and examples | Adding a question takes one choice |
| Builder | "Undo" after deleting a question (today it is gone at once) | Undo restores the question and its rules |
| Builder | Phone preview beside the form on wide screens | Updates as you type |
| Builder | Drag to reorder, keeping Move up and Move down | WCAG 2.5.7 holds: no drag-only action |
| Share | Download the QR code; print a one-page poster | Poster fits one sheet |
| Presentation | QR code, large count that ticks up, pause control | Passes 2.2.2 |
| Presentation | After closing, reveal results one question at a time | Only what the release rules allow |
| Results | Switch counts and percentages; search written answers | Search only after the comment threshold is met |

Drag to reorder was left out of the redesign on purpose. It is the first thing to drop if size matters.

### M4. Showcase (medium)

| Task | Done when |
| --- | --- |
| Rich demo data: a course review, an event survey and a workplace pulse using every question type, at least 12 answers with comments, one pair of runs to compare | A fresh seed fills every screen |
| `/demo`: answer a sample survey, then see sample results and a short note on what the organiser can and cannot see. Built from the real components on fixed data | Works with the server switched off; clearly labelled as a sample |
| First-run checklist on an empty dashboard: create, add a question, publish, share | Ticks itself off; can be dismissed |
| Landing page: "Try the demo" button beside the join box | One click from the front page to a question |
| README: what and why, screenshots, a short GIF, architecture picture, how the anonymity works, local run | A stranger understands it without running it |
| `SECURITY.md`, a licence you choose, repository social image | Present |

### M5. Ready for real users (large; parts need your accounts)

Order of work, each with its own task plan before it starts:

1. Password rules to NIST 800-63B-4: longer minimum, no composition rules, leaked-password check. **Breaking.**
2. Accessibility statement page, WCAG 2.2 rules in the automated scan, then a manual pass with a screen reader, a real phone and WebKit.
3. `security.txt`, account data export.
4. Email invitations and reminders. **Needs an email provider.**
5. Speed measured with Lighthouse against the targets in the research; fix what misses.
6. Later, on demand: second sign-in factor, team access, languages.

### M6. Put it online (needs your yes)

Nothing here starts without it. It is [PLAN-PRODUCTION-00](PLAN-PRODUCTION-00.md) phases 6 and 7 plus `docs/operations/DEPLOYMENT-CHECKLIST.md`: hosts, database branches, secrets, mail, error tracking, uptime checks, backup and restore rehearsal, load test, release gate.

A smaller first step is possible: the client alone on Vercel, showing the landing page and `/demo`, with sign-in and joining hidden. It needs no database and no paid service.

## Not in this plan

Dark mode, a new logo, new chart types, AI features, payment, native apps.

## Risks

| Risk | Answer |
| --- | --- |
| Motion makes tests flaky | Tests run with reduced motion |
| Icons and motion push past the size budget | Check after each phase; load extras with their page |
| The demo drifts from the real app | It uses the real components; a browser test walks it |
| The demo is mistaken for real anonymity guarantees | It is labelled a sample and stores nothing |
| Undo for delete loses data if the tab closes | The draft is kept on the device already; nothing is published until you publish |
