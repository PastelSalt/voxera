# Voxera interface redesign plan

Written 2026-12-22 (PHT). Status: **built. Direction A with the three recommendations below was chosen on 2026-12-22; U1 to U6 are on `feat/client/ui-redesign`, not pushed or deployed.** The text below is the plan as proposed.

Research: `docs/research/UI-DESIGN-RESEARCH-2026-12-22.md`. Mockups: `docs/design/direction-a.html`, `direction-b.html`, `direction-c.html`.

## Goal

Replace the look and the layout, not only the styling: an interface with its own identity, one colour per job, far fewer boxes, a participant page made for a phone, a builder that looks like the form being built, and results that can be read at a glance.

## Decisions

| # | Decision | Recommendation |
|---|----------|----------------|
| 1 | Direction: A Ballot, B Quiet workspace, or C Bold voice | **A**, with B's restraint on creator screens |
| 2 | Participant flow: one question per screen, or one section per screen as a single scroll | One question per screen. A grid question stays on one screen |
| 3 | Labels on the two ends of a rating scale (shown in the mockups, not in the app) | Add them: two optional text settings, a small server change |

The plan below assumes the recommendations. Choosing B or C changes the tokens in U1 and the navigation in U3; the phases stay.

## What the mockups show that the app does not have yet

| Shown | What it needs |
|-------|---------------|
| One question per screen with Back and Continue | Client: rework of the take page, keeping "show only when" rules, saved answers and the review step |
| Labels on rating ends | `QuestionSchema` accepts them; builder, participant page and results show them |
| "70% of invitations answered" | Results page reads the invitation count. Shown only when invitations were issued |
| Settings panel for the selected question, Move down | Client only |
| Top bar with four sections (direction A) | Client only. The 10 sidebar entries become four sections with a second row |
| Grid question as one stacked chart | Client only; the results data already has the rows |

Everything else is restyling of what exists.

## Design tokens (direction A)

| Role | Value |
|------|-------|
| Ink (text, firm lines, top bar) | `#17204D` |
| Secondary text | `#4A5278` |
| Line / ground / paper | `#C3C9DE` / `#E8EBF5` / `#FFFFFF` |
| Action | `#2B3FC4` |
| Danger, and the status stamp | `#C62828` |
| Current item | `#FFD34D` |
| Chart, low to high | `#AAB3EE`, `#5262CF`, `#1F2F9E`; opt-out hatched grey |
| Headings / text | Archivo (wide, 800) / Atkinson Hyperlegible Next, shipped with the app |
| Radius | 3 px controls and sheets, 4 px answer rows |

Red is no longer the action colour. Every pair above is checked for WCAG AA contrast in U1, before any screen uses it.

The one signature element is the **stub**: a tear-off strip with a perforated edge that holds who is asking and the privacy mode, apart from the answers. It appears on participant screens only, and never claims more than the mode does.

## Phases

Each phase ends with client lint, unit tests, build, bundle budget, browser tests with the accessibility scan, and before/after screenshots. One commit per phase, on a new branch `feat/client/ui-redesign`, so any phase can be dropped.

**U1. Foundations.** Rewrite `theme.js` around the roles above. Add the two font packages. Fields with the label above instead of floating inside. Replace the card-per-thing components in `ui.jsx` with a sheet, a row list and a section heading.
*Done when:* one page uses them all and contrast is checked.

**U2. Participant flow.** Intro, questions, review, done, live join and event pages: stub, progress, full-width answer rows at least 48 px tall, numbered scale in place of stars, Back and Continue.
*Done when:* the whole journey works one-handed at 390 px and by keyboard alone.

**U3. Navigation, lists and dashboard.** Top bar and second row, assessments and library lists as rows, dashboard built around "what needs you" (drafts to publish, open assessments, closed ones with results) instead of two counts.
*Done when:* every current destination is at most two clicks away and the phone header is one row.

**U4. Results.** Summary line first, grid as one chart, rating average and distribution together, opt-outs in grey, suppressed and not-yet-closed states shown in words with no numbers.
*Done when:* the demo workshop's results fit on far fewer screens than today's two and the privacy tests pass.

**U5. Builder.** The form as a document; the selected question editable in place; its settings in a side panel (a bottom sheet on phones); Save and Publish always visible; details, consent, schedule and limits behind one "Settings" view.
*Done when:* adding, editing, reordering and publishing all work by keyboard, and the builder browser tests pass.

**U6. Public pages.** A shorter landing page that shows the real product (a ballot with its stub) instead of a feature grid, plus sign-in, register, help, privacy, terms and error pages in the new style.
*Done when:* no screen is left in the old style.

## Constraints

- First-load JavaScript within 160 kB gzip (149.8 kB today). No new UI or chart library; MUI stays.
- No third-party requests from the app; fonts are served by it.
- Suppression, comment minimum and after-close release rules do not change. No "absolute anonymity" wording.
- WCAG 2.1 AA; colour is never the only signal; chart segments carry their values.
- Browser tests find controls by visible name, so a renamed control changes its test in the same commit.
- Local only until asked: no push, no deploy.

## Out of scope

Dark mode, a new logo, animation beyond opening and closing, drag-and-drop, new question types.
