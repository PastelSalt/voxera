# What Voxera should contain, what it should not, and which guidelines apply

Researched 2026-12-22 (PHT). No code changed. This is research for planning, not legal advice.

**Assumption:** Voxera is run from the Philippines (the project keeps Philippine time). If it serves people in other countries, their privacy laws apply too and were not researched here.

Each source is marked **[read]** (the page itself was read), **[summary]** (a law firm, search result or vendor summary, not the original), or **[unread]** (could not be opened). Lines under "Recommendation" are judgement, not something a source says.

## The short answer

Voxera already does the hard part well: answers are stored apart from identity, results stay hidden until closing and below a minimum group size, and consent is asked before anyone answers. The gaps are mostly in **what people are told**, **what creators can do without writing JSON**, and **a few rules that current standards have moved past**.

| # | Gap | Why it matters |
| --- | --- | --- |
| 1 | Participants are not told who is collecting, why, for how long, or whom to contact | The Data Privacy Act lists these as things a person must be told |
| 2 | A creator can set the minimum group size to 1 | It switches the anonymity protection off |
| 3 | Branching ("show this question if…") and scoring are edited as raw JSON | Most creators cannot use them |
| 4 | Password rules require mixed characters and only 10 characters | NIST now forbids composition rules and asks for 15 without a second factor |
| 5 | No invitation emails or reminders | Creators must hand out codes one by one |
| 6 | No accessibility statement, `security.txt`, or account data export | Expected of a public service; export supports a legal right |
| 7 | The landing page advertises a mode that does not exist | Visitors read about a mode nobody can use (it is marked "planned") |

## 1. What participants should be told and able to do

| Item | Source | Voxera today |
| --- | --- | --- |
| Who is collecting (name of the person or organisation) and how to reach them | RA 10173 §16(b) [read]; NPC consent circular 2023-04 §3 [summary] | **Missing.** The intro page shows title, description, consent notice and mode |
| Purpose, what data, who receives it, how long it is kept | RA 10173 §16(b) [read] | Partly. Only the creator's free-text consent notice |
| Their rights, and that they may complain to the National Privacy Commission | RA 10173 §16 [read] | **Missing** from the intro and the privacy notice |
| Given at the moment consent is asked, in plain words, with detail available on demand | NPC 2023-04 §3 [summary] | Partly |
| A clear action to agree; silence is not consent; withdrawing is as easy as agreeing | NPC 2023-04 §§10, 13 [summary] | Agreeing: yes (unticked box). Withdrawing before sending: close the tab, not stated |
| Taking part is voluntary, and any question may be left unanswered | AAPOR Code I.A.3 [read] | Partly. Creators can make any question required, with no built-in "prefer not to say" |
| No false claims about who is asking or why | AAPOR Code I.A.2, I.A.4 [read] | Not checked by the product |
| Extra care for minors | AAPOR Code I.A.5 [read] | **Nothing** about age |
| Check answers before sending | GOV.UK check answers [read] | Yes. No "change" link per question |
| After sending: reference, what happens next, contact, a way to keep a record | GOV.UK confirmation pages [read] | Reference and optional email receipt only |

**Recommendation:** make "who is asking", a contact address and the retention period required fields before publishing, and show them on the intro page under a short "About your data" section. This is the most valuable single change.

## 2. Anonymity rules

| Rule | Source | Voxera today |
| --- | --- | --- |
| Default minimum of 5 responses for scores | Viva Glint [read], Qualtrics [read] | Yes, default 5 |
| A floor the creator cannot go below (Glint allows 3 to 5 for confidential surveys) | Viva Glint [read] | **No floor.** `min_group_size` accepts 1 |
| A higher minimum for written comments (Glint default 10; Qualtrics default 5) | [read] | One threshold for everything |
| Hide a second group when a small one could be worked out by subtraction | Viva Glint "suppression" [read], Qualtrics [read] | No filters or breakdowns yet, so little exposure. Needed before adding any |
| Fix the anonymity setting when the survey opens | LimeSurvey [read] | Yes (mode and threshold cannot be weakened after publishing) |
| Do not promise more than the system gives | Qualtrics says it "cannot guarantee protection in any and all situations" [read] | Yes, the privacy notice is candid |

**Recommendation:** floor of 3, default 5, and a separate comment threshold defaulting to 10.

## 3. What creators should have

Compared with LimeSurvey (open source, the closest comparison) and the guidance above.

| Feature | Verdict | Voxera today |
| --- | --- | --- |
| Single choice, multiple choice, dropdown, text, rating, Likert, scale, date, ranking, yes/no, file | Core | Yes (14 types). Likert questions added from the question bank show no choices: a bug |
| Branching by earlier answers, built with menus | Core | Stored and applied, but edited as JSON |
| Email invitations and reminders to people who have not answered [LimeSurvey, read] | Core for the membership mode | **Missing** |
| Start and end dates, response limits, close by hand | Core | Yes |
| Preview, duplicate, templates | Core | Yes |
| Export (CSV, spreadsheet, PDF, codebook) | Core | Yes |
| Co-owners or team access to one assessment | Core for organisations | **Missing** (sharing covers templates and frameworks) |
| Number and time answers, grid questions, "don't know" option, random option order | Useful | Missing |
| Matrix of the same scale over several items | Useful | Missing |
| More than one language | Useful; matters for mixed Filipino and English audiences | Missing |
| Breakdowns and comparison by group | Useful, but only with the suppression rule in §2 | Compare runs only |

## 4. What it should not contain

| Leave out | Reason |
| --- | --- |
| IP address, device or browser details stored with answers | Project rule, and RA 10173 §11 asks for no more than needed [read] |
| Precise submission times on anonymous answers | LimeSurvey blanks the date for anonymised responses [read]; Voxera keeps the day only |
| Any "absolute anonymity" wording | Project rule; vendors disclaim it too |
| Pre-ticked consent, or consent assumed from silence | NPC 2023-04 [summary] |
| Sales or fundraising dressed as research | AAPOR Code I.A.2 [read] |
| Asking for names, emails or ID numbers in an anonymous survey without a warning | It defeats the mode. Voxera accepts an "email" text format with no warning |
| Required sensitive questions with no way to decline | AAPOR best practices [read] |
| Forced password changes and "one capital, one symbol" rules | NIST SP 800-63B-4 [read] |
| Results visible while answers are still arriving | Keep Voxera's current rule |

**Candidates to cut or merge** (judgement; you decide):

- **"Identified participation: planned"** on the landing page. Remove until it exists.
- **End-to-end encryption.** It is switched off pending a review. Either schedule the review or remove the code and the key settings, which add screens nobody can use.
- **Three libraries** (templates, question bank, frameworks). Frameworks are described as "informational aids"; if no one needs them, cut them or fold them into templates.
- **Events and Live sessions** are two menu entries for one activity. Merge them.

## 5. Guidelines to follow

### Writing questions (AAPOR best practices [read])

- One idea per question; no double-barrelled or leading wording.
- Short, plain words the audience uses.
- Choices that do not overlap, cover every reasonable answer, and run in a logical order.
- Offer "don't know", "neutral" or "prefer not to say" where it fits, especially for sensitive topics.
- General questions before specific ones; earlier questions can colour later answers.
- Test the questionnaire with a few real people before opening it.
- Agreeing with statements invites "yes" answers. Voxera's default Likert choices are Disagree, Neutral, Agree.

**Recommendation:** short hints in the builder, and a "check this question" warning for two questions joined by "and". Do not block publishing.

### Form design (GOV.UK Design System [read])

Written for government services, so treat it as good practice rather than a rule for surveys.

- One thing per page helps people; long questionnaires can offer it as a choice.
- Mark optional questions "(optional)". GOV.UK says never to mark required ones with asterisks, which Voxera does.
- Back link on every step; label the forward button "Continue".

### Accessibility

- WCAG 2.2 has been the W3C Recommendation since October 2023 [read]. New at A and AA: focus not hidden (2.4.11), no drag-only actions (2.5.7), targets at least 24 px (2.5.8), help in a consistent place (3.2.6), no asking twice (3.3.7), sign-in without memory puzzles (3.3.8).
- Voxera's automated check stops at WCAG 2.1. Add the 2.2 rules, then check by hand what tools cannot.
- Publish an accessibility statement with at least: the commitment, the standard applied, and how to report a problem (W3C WAI [read]).

### Privacy law (Republic Act 10173 [read] unless marked)

- Transparency, legitimate purpose and proportionality (§11). Keep data only as long as necessary. Voxera keeps answers forever unless the creator sets a period.
- Consent is one lawful basis among several (§12). School and workplace evaluations may rest on another; that is a question for whoever runs it.
- Health, education, age, religion and similar are **sensitive** personal information (§§3, 13). Course evaluations and free text can contain them.
- People may access, correct, block or erase their data and get a copy of it (§§16, 18). Voxera can delete an account but cannot export it.
- Breaches must be notified promptly (§20(f)); NPC materials say within 72 hours [summary].
- **Not settled:** whether the operator must register a data protection officer and processing system (NPC Circular 2022-04). Sources disagree on the thresholds (250 staff, or 1,000 people's data or sensitive data) [summary]. Check before launch.

### Security

- Passwords (NIST SP 800-63B-4 [read]): at least 15 characters when there is no second factor, 8 with one; allow 64 or more; no composition rules; screen against leaked passwords; no scheduled changes; limit failed attempts; allow paste and password managers. Voxera asks for 10 with mixed case, number and symbol, and has no second factor.
- Publish `/.well-known/security.txt` with `Contact` and `Expires` (RFC 9116 [read]).
- Use OWASP ASVS 5.0.0 [read] as the review checklist before launch.

## 6. Proposed direction

Breaking changes are allowed, so they are marked.

| Phase | Contents | Breaking |
| --- | --- | --- |
| A. Trust | "About your data" on the intro page; required contact and retention before publishing; threshold floor and comment threshold; rewritten privacy notice; fix the Likert bug | Yes: publishing needs new fields, and thresholds below 3 are raised |
| B. Builder | Menus for branching and scoring in place of JSON; "don't know" and "optional" handling; number, time and matrix questions; writing hints | Yes: question settings change shape |
| C. Reach | Email invitations and reminders; team access to an assessment; languages | Needs an email service |
| D. Public readiness | Accessibility statement and WCAG 2.2; `security.txt`; account export; new password rules and a second factor | Yes: password rules |
| E. Trim | Remove or merge the items in §4 that you choose | Yes |

**Recommendation:** A, then B. A closes the legal and anonymity gaps with small changes; B is what creators will notice most.

## Decisions needed

1. **Who is it for first?** School course and peer evaluation, workplace feedback, or events. This decides minors, languages and which features in §3 come first.
2. **What may be cut?** Encryption, frameworks, the Events and Live split.
3. **Will there be an email service** for invitations and reminders? It costs money at volume and needs an account.

## Not covered

- Pew Research's question-writing page and the Privacy Commission's site refused automated reading [unread].
- The ICC/ESOMAR code downloaded but is encrypted and could not be read [unread].
- NPC 2023-04's position on pre-ticked boxes, bundled consent and children was in neither summary.
- No users were interviewed; "useful" and "core" are judgement.

## Sources

Read:

- [Republic Act 10173, Data Privacy Act](https://lawphil.net/statutes/repacts/ra2012/ra_10173_2012.html)
- [AAPOR Code of Ethics, June 2026](https://aapor.org/wp-content/uploads/2026/06/AAPOR-2026-Code-of-Ethics-Final-.pdf)
- [AAPOR Best Practices for Survey Research](https://www.aapor.org/Standards-Ethics/Best-Practices/)
- [Viva Glint: confidentiality thresholds](https://learn.microsoft.com/en-us/viva/glint/setup/manage-confidentiality-thresholds)
- [Qualtrics: confidentiality overview](https://www.qualtrics.com/support/confidentiality-overview-ex/)
- [GOV.UK: question pages](https://design-system.service.gov.uk/patterns/question-pages/), [check answers](https://design-system.service.gov.uk/patterns/check-answers/), [confirmation pages](https://design-system.service.gov.uk/patterns/confirmation-pages/)
- [W3C: what is new in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/), [accessibility statements](https://www.w3.org/WAI/planning/statements/)
- [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/)
- [RFC 9116, security.txt](https://www.rfc-editor.org/rfc/rfc9116)
- [OWASP ASVS](https://asvs.owasp.org/)
- LimeSurvey manual: [participant settings](https://www.limesurvey.org/manual/Participant_settings), [invitations and reminders](https://www.limesurvey.org/manual/Invitations_and_reminders), [question types](https://www.limesurvey.org/manual/Question_types/en)

Summaries:

- [NPC consent circular 2023-04, ACCRALAW](https://accralaw.com/?p=16522)
- [NPC registration circular 2022-04](https://privacy.gov.ph/wp-content/uploads/2023/05/Circular-2022-04.pdf) (seen only through search results)
