# Voxera interface research

Written 2026-12-22 (PHT). Why: the current interface is not liked, even after the visual refresh (`docs/plan/PLAN-VISUAL-00.md`). This file records what is weak about it, what other products and guidelines do, and three directions to choose from. The plan that follows from it is `docs/plan/PLAN-UI-REDESIGN-00.md`.

## Method and limits

- Screenshots of every screen of the local app with demo data (`client/scripts/screenshots.mjs`, 1366 x 768 and 390 x 844). All layout checks passed, so the problems below are about design, not breakage.
- Web search and reading of the pages linked below. Public pages of Tally, Linear, Formbricks and Mentimeter were also viewed in a browser.
- Not done: nobody signed in to another product, so their in-app screens were seen only as their public pages show them. No user testing. The owner has not yet said which parts of the current look bother them most.
- Some sources are old (the NN/g articles date from 2016 and 2017). Search summaries of vendor blogs were treated as opinion and are not relied on here.

## What is weak today

The refresh fixed structure: shared layout, plain labels, charts. What remains is that the app looks generic and soft, and reads as a stack of boxes.

| # | Problem | Where |
|---|---------|-------|
| 1 | Everything is the same box. Cards with 24 px corners and a pale pink border hold one number, one paragraph or six questions alike, so nothing stands out. | Dashboard, overview, results, builder |
| 2 | Shapes are uniformly round (pill buttons, 24 px cards, 14 px fields), which reads as soft and toy-like. | Everywhere |
| 3 | Red does four jobs: brand, main action, current page, chart data. A "Good" rating is drawn in the same red as Delete. | Results, shell |
| 4 | Large empty space around very little content. Two dashboard numbers take a whole row; "6, no limit" gets a full-width card. | Dashboard, overview |
| 5 | The builder looks like a data-entry form: every question repeats a boxed field, a type dropdown, a switch and three text buttons. | Builder |
| 6 | Results give one full-width card per row of a grid question, five cards of mostly zero bars, and no summary at the top. | Results |
| 7 | The participant page is a small card at the top of a blank screen. Stars are small, there is no progress, and who is asking is gone after the first step. | Participant flow |
| 8 | The landing page follows a familiar template: icon feature grid, "Step 01, 02, 03", FAQ, gradient call-to-action block. | Landing |
| 9 | Warm cream background, white cards and soft shadows are a very common default look, so the product has no identity of its own. | Everywhere |

## What others do

### Calm workspaces

- **Linear** ([2026 refresh](https://linear.app/now/behind-the-latest-design-refresh), [2024 redesign](https://linear.app/now/how-we-redesigned-the-linear-ui)): navigation is dimmer than content; dividers are softened ("Structure should be felt not seen."); fewer and smaller icons; compact tabs; a warmer, less saturated grey; themes built from a base colour, an accent and a contrast value.
- **GitHub Primer** ([buttons](https://primer.style/product/components/button/)): at most one primary button in a group and rarely more than one on a page; danger buttons used sparingly, usually with a confirmation; disabling buttons is discouraged because keyboard users cannot reach them.
- **Vercel Geist** ([colour](https://vercel.com/geist/colors), [type](https://vercel.com/geist/typography)): each colour step has one job (background, hover, border, text); type styles are named by role (heading, label, button, copy).

### Form and survey builders

- **Tally** ([site](https://tally.so/)): the builder is a document. You type, insert blocks the way you would in Notion, and see the form as respondents will. White page, black button, almost no chrome. Results include drop-off by question.
- **Formbricks** ([site](https://formbricks.com/)): rating scales carry labels at both ends and steps are numbered. The marketing site uses strong dark ink and one teal accent.
- **Mentimeter** ([site](https://www.mentimeter.com/), [changelog](https://mentimeter.canny.io/changelog)): large condensed headlines and bold colour; in 2026 more editing moved onto the slide itself and slide settings were gathered into one panel.

### Participant pages

- **GOV.UK** ([question pages](https://design-system.service.gov.uk/patterns/question-pages/), [radios](https://design-system.service.gov.uk/components/radios/)): one question per page by default; a back link and "Continue" on every page; mark optional fields, not required ones; no pre-selected choice; offer "I do not know" where true; if progress is shown, "Question 3 of 9" style; avoid sliders.
- **NN/g** ([forms](https://www.nngroup.com/articles/web-form-design/)): one column, labels above fields, radios rather than a dropdown for two or three options, never a placeholder instead of a label, errors shown with more than colour.

### Results

- **NN/g** ([dashboards](https://www.nngroup.com/articles/dashboards-preattentive/)): length and position are read most accurately, so use bars; avoid pies and gauges; colour is a second cue only.
- **Rating scales**: [Robbins and Heiberger](https://www.jstatsoft.org/article/view/v057i05) recommend diverging stacked bars; [Datawrapper](https://blog.datawrapper.de/divergingbars) argues that 100% stacked bars are easier to label and read. For Voxera: one 100% stacked bar per grid row, all rows in one chart, with opt-out answers in neutral grey.

## What to take

1. **Fewer boxes.** Group with space, headings and a single rule. A border only around something you can act on as a unit.
2. **One colour per job.** Action, danger, brand, chart data and status each get their own.
3. **Quiet navigation, loud content.**
4. **Tighter shapes.** A small radius scale by role instead of one large radius everywhere.
5. **Builder as the form itself.** Edit the question where it appears; settings for the selected question in one side panel.
6. **Participant page built for a thumb.** Full-width answer rows at least 48 px tall, a numbered scale with end labels instead of small stars, progress, and who is asking always one tap away.
7. **Results that answer first.** Response count and what is hidden at the top; grid questions as one chart.

Not to take: decorative motion or 3D, icon-only navigation, drag-only controls, sliders, pie charts.

## Three directions

![The three directions side by side](../design/ui-directions.png)

Static mockups of the results screen, the builder and the phone question screen are in `docs/design/`: `direction-a.html`, `direction-b.html`, `direction-c.html`. They are pictures of a direction, not working screens, and load their fonts from Google Fonts (the app itself would ship its fonts, as it does now).

| | A. Ballot | B. Quiet workspace | C. Bold voice |
|---|-----------|--------------------|---------------|
| Idea | Paper and ink. A tear-off stub marks what identifies you apart from what you answer. | The interface gets out of the way. | The room is speaking: big type, strong colour. |
| Draws on | Ballot papers, GOV.UK | Linear, Primer, Tally | Mentimeter, live polling |
| Colour | White on blue-grey, ink navy, ballpoint blue for action, red kept as a stamp | White and grey, black actions, red only for danger and the logo | Deep aubergine, yellow and coral |
| Type | Archivo headings, Atkinson Hyperlegible text | Inter only | Bricolage Grotesque headings, Inter text |
| Shape | 2 to 4 px, firm lines | 6 to 8 px, rows instead of cards | 16 to 24 px, filled blocks |
| Strength | Recognisably Voxera; legible; privacy is visible in the design | Best for long daily use; cheapest to build well | Most energy for live sessions and events |
| Risk | The stub idea must stay honest and sparing | Can look like many other tools | Tiring on data screens; hardest to keep accessible |

**Recommendation: A.** It is the only one that comes from what Voxera does (separating who answered from what was answered), and it fixes the colour problem because red stops being the action colour. It should borrow B's discipline on the creator screens: quiet navigation and rows, not cards. The stub mark must not suggest more than the product does: it never claims absolute anonymity, and it appears only where an anonymous mode is in use.

## Rules that any direction must keep

- WCAG 2.1 AA, keyboard use, colour never the only signal.
- First-load JavaScript within the 160 kB gzip budget (149.8 kB today), so no heavy UI or chart library.
- No "absolute anonymity" wording; suppression and after-close release rules unchanged.
- Fonts and assets served by the app itself, with no third-party requests.
