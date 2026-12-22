# What Voxera still lacks for production and showcase

Researched 2026-12-22 (PHT), against `feat/client/ui-redesign`. No app code changed.

It builds on [product standards](PRODUCT-STANDARDS-2026-12-22.md) (privacy law, anonymity, features) and [interface research](UI-DESIGN-RESEARCH-2026-12-22.md), and does not repeat them. The plan that follows from it is [PLAN-SHOWCASE-00](../plan/PLAN-SHOWCASE-00.md).

Sources are marked **[read]** (the page was fetched and read) or **[search]** (seen only as a search result summary).

## The short answer

The privacy design and the basic flows are solid. What makes the app feel dull and unfinished is mostly **feedback** (actions finish silently or with a static box), **continuity** (every page change rebuilds the screen with nothing moving), **recognition** (six icons in the whole app) and **nothing to look at** (demo data has one question per assessment). What keeps it from production is mostly hosting, email, monitoring and a few standards.

## 1. What the audit found

Checked in the code on 2026-12-22.

### Faults and leftovers

| Finding | Evidence |
| --- | --- |
| Every page has the same browser title. WCAG 2.4.2 (level A) asks for a title that describes the page | `document.title` is never set |
| The favicon still uses the old red and yellow | `client/public/favicon.svg` |
| The presentation screen asks for the old font, which is no longer shipped | `client/src/pages/LivePresentPage.jsx` |
| A shared link has no preview: no description, image or theme colour | `client/index.html` |
| A creator's own assessment menu offers "Report abuse" | `AssessmentControlPage.jsx` |

The first three are misses from the redesign.

### Feel and interaction

| Finding | Evidence |
| --- | --- |
| A toast system is built and no screen uses it. Success is an inline box on some screens and nothing on others | `providers/useToast.js` has no importer |
| No page transitions or motion beyond Material UI's own defaults | `index.css` is the only file with motion rules |
| Six distinct icons: menu, more, close, back and two expand arrows | imports of `@mui/icons-material` |
| Each page builds its own shell, so the top bar and tabs are rebuilt on every change | 23 pages render `CreatorShell`; routes are not nested |
| The presentation screen shows a code but no QR code, and never reveals results | `LivePresentPage.jsx` |
| Deleting a question in the builder happens at once, with no undo | `AssessmentBuilderPage.jsx` |
| The finish screen is static | `AssessmentDonePage.jsx` |

### Showcase

| Finding | Evidence |
| --- | --- |
| Demo data is one rating question per assessment, six answers, no written comments, so results, grids and comment handling cannot be seen | `DemoDataSeeder.php` |
| Nothing is online, so there is nothing to click | `render.yaml` header; `docs/operations` |
| README has no screenshots, demo tour or architecture picture; no `LICENSE` or `SECURITY.md` | repository root |
| A new creator gets an empty list and no guided first steps | `DashboardPage.jsx` |

### Production

| Missing | Already planned in |
| --- | --- |
| Hosting, domain email, error tracking, uptime checks, backups with a restore rehearsal | [PLAN-PRODUCTION-00](../plan/PLAN-PRODUCTION-00.md) phase 6 |
| Load test and release gate | same, phase 7 |
| Email invitations and reminders, team access, languages | product standards §6, phase C |
| Accessibility statement, WCAG 2.2 checks, `security.txt`, account data export, password rules without composition requirements, second factor | product standards §6, phase D |
| A check on a real phone, WebKit and a screen reader | not done for the redesign (`LOG.md`) |

The password rule still requires mixed case, a number and a symbol (`AuthController.php`), which NIST SP 800-63B-4 forbids.

## 2. Standards for motion

| Rule | Source |
| --- | --- |
| Most UI animation: 100 to 500 ms. Toggle about 100 ms; a modal 200 to 300 ms; at 500 ms it starts to drag | [NN/g duration](https://www.nngroup.com/articles/animation-duration/) [read] |
| Entering eases out and runs a little longer than leaving. The more often it is seen, the shorter and subtler it should be | same [read] |
| Movement caused by an action should be able to be switched off (2.3.3, level AAA). `prefers-reduced-motion` is a sufficient technique. Colour and opacity changes do not count as motion | [WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) [read] |
| Anything that moves on its own for more than five seconds needs a way to pause or hide it (2.2.2, level A). Content that updates itself needs one regardless of length | [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) [read] |
| Success and progress messages must reach screen readers without taking focus: `role="status"` (4.1.3, level AA) | [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) [read] |
| Material UI's durations run from 150 to 375 ms, with 225 entering and 195 leaving | [MUI transitions](https://mui.com/material-ui/customization/transitions/) [read] (the page is v9; Voxera uses v6, which has no built-in reduced-motion switch) |

The live response count updates itself, so 2.2.2 applies to it today.

### How to animate here

| Option | Size | Verdict |
| --- | --- | --- |
| CSS transitions and keyframes | none | Use for almost everything |
| React's `<ViewTransition>` for page changes | none: exported by the installed React 19.3.1. React Router 7.18's `BrowserRouter` already updates inside `startTransition` (checked in `node_modules`), which it needs | Use. Browsers without it simply do not animate |
| An animation library | tens of kB | Avoid: first-load script is 150.6 kB of a 160 kB budget |

Same-document view transitions work in Chrome 111, Safari 18 and Firefox 144 or later [search]. React Router's own `viewTransition` prop is being replaced by React's component [search].

The existing reduced-motion rule in `index.css` selects `*`, `::before` and `::after`. It does not reach `::view-transition-*`, so those need their own lines.

## 3. Standards for icons and empty screens

| Rule | Source |
| --- | --- |
| A text label goes with an icon and stays visible; hover-only labels are not enough. Few icons are understood alone | [NN/g icons](https://www.nngroup.com/articles/icon-usability/) [read] |
| Keep icons simple. If one takes more than five seconds to think of, it will not communicate | same [read] |
| An empty screen should say what is going on, teach what can appear there, and give a button that does it. Never show "nothing here" while still loading | [NN/g empty states](https://www.nngroup.com/articles/empty-state-interface-design/) [read] |

`@mui/icons-material` is already installed and only imported icons are shipped.

## 4. Progress indicators in surveys

A meta-analysis of 32 experiments found that a steady progress bar did not significantly reduce drop-off. One that starts fast and slows down did; one that starts slow increased it ([Villar, Callegaro and Yang, 2013](https://research.google/pubs/pub41653)) [search].

**Recommendation:** keep the honest "Question 2 of 5". Animate the change, never the speed.

## 5. Standards for showcase and speed

| Rule | Source |
| --- | --- |
| Good: largest content painted within 2.5 s, response to input within 200 ms, layout shift 0.1 or less, at the 75th percentile, phones and desktops apart | [web.dev vitals](https://web.dev/articles/vitals) [read] |
| A link preview needs `og:title`, `og:type`, `og:image`, `og:url`; add a description and image alt text | [Open Graph](https://ogp.me/) [read] |
| GitHub social preview: 1280×640, under 1 MB, public repositories only | [GitHub Docs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview) [read] |
| Reviewers try the live demo before reading the README; a short GIF helps; a broken demo is worse than none | portfolio guides [search], opinion rather than a standard |

## What to avoid

- Confetti, parallax, scroll-triggered reveals, looping decoration. They compete with the questions and several trip the rules above.
- Animating anonymous results while answering is open. Results stay hidden until close; motion must not become a way round that.
- Icons without words, emoji as icons, or a different icon style per screen.
- Third-party analytics, fonts or embeds, above all on participant pages.

## Not covered

- Material 3's own motion token page could not be retrieved; Material UI's values are used instead.
- No users were watched or asked. "Dull" is taken from the owner, and the fixes are judgement.
- No Lighthouse or real-device measurements were taken.
