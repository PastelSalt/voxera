# Requirement check against PROJECT-SPECS.md

Checked on the local machine, 2026-12-22. **Met** means the behaviour exists and is covered by a test or was exercised in a browser. **Partly** names what is missing. **Deferred** is a decision not to ship it yet.

## §22 MVP acceptance criteria

| Criterion | State | Evidence |
|---|---|---|
| Register and log in | Met | `SecurityTest`, browser test "registering asks for an email check" |
| Create an assessment | Met | Browser test "create, publish and submit" |
| Add, edit and reorder questions | Met | Builder, with Move up and Delete. Reordering is by buttons, not drag and drop |
| Publish | Met | `BackendFoundationTest`, browser test |
| Open without registering | Met | Browser tests |
| Submit a response | Met | Browser tests |
| Backend validates availability | Met | `PublicAssessmentController::submit`, `BackendModulesTest` |
| Backend enforces response limits | Met | Concurrency test `capacity is never exceeded` (PostgreSQL) |
| Repeated submissions handled safely | Met | Concurrency tests for retries and tokens; browser retry test |
| Creator views authorised results | Met | After closing, above the minimum group size |
| Distinguishes identified and anonymous | **Partly** | Anonymous modes work and are labelled. Identified mode is **deferred**: it is refused at publish |
| Privacy disclosures are accurate | **Partly** | Rewritten to match the code and [THREAT-MODEL.md](../security/THREAT-MODEL.md). Needs the owner's approval and a legal review |

## §12 High-priority requirements

| ID | Requirement | State | Evidence or gap |
|---|---|---|---|
| FR-001 | Creator registration and authentication | Met | `AccountAndMaintenanceAuditTest`, `SecurityTest` |
| FR-002 | Assessment creation and management | Met | `BackendModulesTest`, `LifecycleTest` |
| FR-003 | Questionnaire builder | **Partly** | No drag and drop, subsections or question duplication. Scales and visibility rules are edited as JSON |
| FR-004 | Accountless participation | Met | Browser tests |
| FR-005 | Links and QR codes | Met | Assessment share page. Live sessions use a typed code, with no QR image |
| FR-006 | Question validation | Met | `QuestionTypeAuditTest` |
| FR-007 | Response submission | Met | `BackendFoundationTest` |
| FR-008 | Response capacity | Met | Concurrency test |
| FR-009 | Participant capacity | Met | `CompletenessTest` |
| FR-010 | Scheduling | Met | `AccountAndMaintenanceAuditTest` |
| FR-012 | Anonymous participation | Met | `PrivacyTest`. Limits are in the threat model |
| FR-013 | Anonymous membership verification | Met | `LifecycleTest`. A database operator could still correlate |
| FR-014 | Duplicate prevention | Met | Concurrency tests |
| FR-015 | Encrypted response storage | **Deferred** | End-to-end encryption is built and tested but switched off until an independent review. Without it, answers are readable in the database |

## Gaps in lower-priority requirements

| Item | Gap |
|---|---|
| FR-018 Email receipts | Sends the reference code only. No answer copy, title or date |
| §6.2 Live assessment | No leaderboard. Answer totals appear after the session closes, not live |
| §7.1 Events | No event-wide report export |
| §11.1 Analytics | No participation rate or completion rate |

## Not checked

- A real Android or iOS phone.
- A screen reader. The automated scan and a keyboard pass cover part of WCAG 2.1 AA only.
- Email delivery through a real provider.
- Anything hosted: no staging or production environment exists.
