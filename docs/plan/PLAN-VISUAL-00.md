# Voxera visual improvement plan

Written 2026-12-22 (PHT). Status: **direction B approved and built on 2026-12-22** (branch `feat/client/visual-refresh`). The findings below describe the screens as they were before.

## What was looked at

The local app with demo data: the public and participant pages and the main creator pages at 1366 x 900 and 390 x 844, the whole landing page, the whole builder, the participant review step, and the builder at 1366 x 768.

Not looked at: live host and presenter screens, the public event hub, event control, template and framework detail, encryption keys, sessions, platform admin, dialogs and error states. Phase V1 includes capturing them.

## Summary

The public pages look finished. The signed-in workspace looks like a set of unstyled forms: the theme sets colours, type and corners, but most pages place controls straight on the page with no layout, hierarchy or data display. The work is mostly in the workspace and the participant flow, not in the brand.

## Findings

Ordered by how much they affect someone using the app.

| # | Finding | Where seen |
|---|---------|-----------|
| 1 | Results are lines of text such as `3 · 1`, `4 · 3`. No chart, average or label saying which number is the rating and which the count. A chart card with a table toggle exists (`components/analytics/QuestionChartCard.jsx`) and no page uses it. | Results |
| 2 | Internal values are shown as labels: `fully_anonymous`, `anonymous_visible_membership`, `multiple_choice`, `rating_scale`, `e2ee enabled`, `min group size`, lowercase `builder / share / results`, `status / all / newest`. | New, builder, question bank, filters, control center |
| 3 | No action hierarchy. The control center shows ten actions as identical red text buttons, so `Delete` and `Report abuse` weigh the same as `Share`. Red means brand, link and danger at once. | Control center, assessment list, question bank |
| 4 | The builder is one long column: 13 settings before the first question, two raw JSON boxes on every question, and `Save` / `Publish` scroll out of reach. | Builder |
| 5 | No shared page layout. Fields and primary buttons stretch the full width, links are centred on left-aligned pages, and cards have different inner spacing. | Most workspace pages |
| 6 | Dashboard is two plain counts and four centred text links. Capacity is text although `components/CapacityMeter.jsx` exists and is unused. | Dashboard, control center |
| 7 | Sidebar is 13 flat items with repeated icons (gear x3, layers x2, quiz x2). At 768 px height its bottom card overflows the screen. | Workspace shell |
| 8 | On a phone the header takes about 145 px: title, then a row with `Sign out` and a large `Landing Page` button. | Workspace shell, phone |
| 9 | The participant card changes width between steps (about 550 px on the intro, 275 px on the questions). Rating stars are about 24 px, small for touch. No progress indication. The review step shows answers in an info banner as `question?: 4`. | Participant flow |
| 10 | Create forms sit above the lists they add to. Empty lists are bare headings (`Membership roster`, `Invitations`). Disabled text buttons are barely visible. | Participants, templates, question bank, events, profile |
| 11 | Landing page still carries developer text: "Explore the Creator Workspace scaffold or test the participant entry flow while the API modules are developed", and "Built with React, MUI, Laravel & Neon". The workflow section comes after the FAQ. | Landing |
| 12 | Small roughness: password strength bar is red before anything is typed, default blue links on sign-in and register, "Extend server session to 30 days", "Voxera route" on the 404, plain "Loading page…" text. | Auth, 404, loading |

## Direction

| | Approach | What you get | Cost |
|---|----------|--------------|------|
| A | **Tidy only.** Fix labels, spacing and button styles page by page. | Findings 2, 3, 11, 12. Pages still differ from each other. | Smallest |
| **B** | **Shared layout, same brand (recommended).** A few layout components, then rebuild workspace and participant pages on them. | All findings. One consistent app. | Medium |
| C | **New identity.** New palette, type and landing page, then B. | A more distinctive look. | Largest; throws away the public pages that already work |

B is recommended because the problems are layout and hierarchy, which a new palette would not fix.

## Design rules for B

- **Brand kept:** red `#D32F2F`, yellow `#F5B700`, warm off-white, Plus Jakarta Sans headings, Inter text. All colours come from `theme.js` tokens, no hex values in pages.
- **Action levels:** one filled red button per view; secondary actions outlined in neutral; low-priority actions in an overflow menu; destructive actions in that menu, red, with a confirm dialog. Links that navigate are not styled as buttons.
- **Widths:** forms at most 640 px, reading pages 760 px, data pages 1100 px, participant flow 600 px on every step.
- **Words:** one label map turns every stored value into plain English ("Fully anonymous", "Rating scale"). Sentence case everywhere.
- **States:** every list has an empty state that says what goes there and offers the next action; saving shows success or the error; loading shows the page's shape.
- **Touch:** targets at least 44 px on the participant flow.

Sketch of the two screens that change most:

```text
Results                                   Control center
Orientation Feedback   [Closed]           Workshop Feedback   [Published]
6 responses            [Export v]         [Share]  [View results]  [Close]  [...]

How useful was the session?               Responses   6 of unlimited  [meter]
Average 4.2 of 5        [Table]           Invitations 0 of unlimited  [meter]
3 stars  ##          1
4 stars  ######      3                    Tabs: Overview | Questions |
5 stars  ####        2                          People | Results
```

## Phases

Each phase ends with the client lint, build, bundle budget, browser tests and accessibility scan passing, and a before/after screenshot set to look at.

**V0. Quick fixes** (worth doing under any approach)
Developer text on the landing page, section order, label map for stored values, strength bar, link colour, 404 and session wording.
*Done when:* no underscore value or developer note is visible on any captured screen.

**V1. Foundations**
Screenshot script for every screen in both sizes (`client/scripts/screenshots.mjs`), including the screens not yet looked at. Theme tokens for spacing, status and danger. Shared `PageHeader`, `PageBody` (width presets), `SectionCard`, `ActionBar`, `EmptyState`, `LoadingState`.
*Done when:* components exist and one page uses all of them.

**V2. Workspace shell**
Sidebar grouped (Work, Library, Run, Settings) with distinct icons and no filler card; settings pages under one entry; account menu holding sign out and the home link; one-row header on phones.
*Done when:* the sidebar fits at 1366 x 768 and the phone header is one row.

**V3. Results, dashboard, control center**
Charts from the existing chart card, using CSS bars (no chart library); averages for ratings; capacity meters; stat tiles; action hierarchy. Suppressed and open-assessment states keep showing no numbers.
*Done when:* a closed demo assessment reads at a glance and the privacy tests still pass.

**V4. Builder and creation forms**
Settings grouped and collapsed beside or above the questions, JSON behind "Advanced", sticky save/publish bar, lists before create forms (create in a dialog), empty states.
*Done when:* the first question is visible without scrolling at 1366 x 768.

**V5. Participant flow and public pages**
Fixed-width card on every step, progress for multi-section assessments, larger choice and rating targets, a proper review list, a clear finished screen. Live join and event pages on the same shell. Landing: tighten the hero on phones and reduce repeated cards.
*Done when:* the whole participant journey is usable one-handed at 390 px and the keyboard test still passes.

V3 and V4 are independent of each other once V1 and V2 are in.

## Constraints

- Initial JavaScript stays under the 160 kB gzip budget (149.0 kB today), so no heavy UI or chart library.
- Privacy wording never claims absolute anonymity; results rules (suppression, after-close release) do not change.
- Browser tests find controls by their visible names. Renaming a label means updating the test in the same change.
- Accessibility: WCAG 2.1 AA scan stays clean; colour is never the only signal in charts or status.

## Out of scope

Dark mode, a new logo, animation beyond basic transitions, backend or API changes, drag-and-drop in the builder (a feature gap recorded separately in the requirements check).
