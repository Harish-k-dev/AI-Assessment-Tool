# Frontend Task Plan

Order matches the one-month plan. Each task is a single, prompt-sized unit with a clear check. Suggested owner roles assume the frontend part of the team of six; adjust to the people you have.

## Week 1: Foundations

| ID | Task | Done when |
|---|---|---|
| FE-01 | Create Next.js project, install dependencies, add `globals.css`, `tailwind.config.ts`, `status.ts`, `api.ts`, `format.ts` from the code folder | App runs, tokens visible on a test page in light and dark mode |
| FE-02 | Load fonts (Poppins, Inter) with `next/font` and expose CSS variables | Headings and body use the right fonts |
| FE-03 | Add shadcn/ui primitives and map button variants to tokens | All button variants render correctly |
| FE-04 | Build `TopBar`, `Sidebar`, `PageHeader`, `UserMenu`, theme toggle | Shell works on mobile and desktop |
| FE-05 | Build `StatusBadge`, `DeadlineChip`, `EmptyState`, `ErrorState`, `LoadingRows`, `ConfirmDialog` | Storybook-style test page shows every state; unit tests pass |
| FE-06 | Login page, Google sign-in, `/denied`, `useMe`, `RoleGuard`, role layouts | Each role lands on its own home; wrong role redirects |
| FE-07 | Set up MSW mock mode with fixtures | App runs without the backend |

## Week 2: Faculty authoring and student submission

| ID | Task | Done when |
|---|---|---|
| FE-08 | Faculty dashboard (F1) with status filter | Lists assignments from mock or API |
| FE-09 | Wizard shell with stepper, Type and Basics steps | Draft created on first Next |
| FE-10 | Core idea step and Settings step with Zod validation | Late penalty, group and deadline validate |
| FE-11 | `RubricBuilder` and `LevelsEditor` with running total | Mismatched total blocks Save; unit tests pass |
| FE-12 | `SamplesUploader` and `FileDropzone` | Upload and remove work, errors shown |
| FE-13 | Validation checklist, Save and Publish buttons, assignment overview | Status badge updates after each action |
| FE-14 | Student dashboard and subject page (S1, S2) | Shows only published assignments, due soon chips |
| FE-15 | Assignment detail and `SubmitPanel` (S3) with late banner and attempt history | Resubmission and late states work |
| FE-16 | `GroupManager` (S4) | Create, add, leave; locked after deadline |

## Week 3: Evaluation, review and release

| ID | Task | Done when |
|---|---|---|
| FE-17 | `SubmissionTable` with filters, progress bar and polling (F4) | Filters work; progress updates during evaluating |
| FE-18 | `SubmissionViewer` with lazy-loaded PDF viewer and text toggle | PDF and text both display |
| FE-19 | `CriterionRow`, `MarksInput`, `PenaltyLine`, review footer (F5) | Editing a mark updates the total and saves |
| FE-20 | `MemberMarks` for group overrides | Per-member override saved |
| FE-21 | Approve, approve and next, keyboard shortcuts, bulk approve | Flow works end to end |
| FE-22 | Release summary and confirmation (F6) | Warning appears when unreviewed items exist |
| FE-23 | Student result page (S5) and `NotReleased` state | Shows marks and reasons after release; correct state before |

## Week 4: Admin, Google Form, polish

| ID | Task | Done when |
|---|---|---|
| FE-24 | Admin users list, form and CSV upload with preview | Valid rows import, errors listed |
| FE-25 | Subjects and mapping editor | Faculty and students can be mapped |
| FE-26 | Audit log table | Filters and expandable rows work |
| FE-27 | Google Form type: link field, student "Open form" view, manual mapping queue screen | Link saved; student sees the button |
| FE-28 | Accessibility pass across all screens | Checklist complete, issues fixed |
| FE-29 | Responsive pass at 375, 768, 1280 px | No horizontal page scroll; review usable on tablet |
| FE-30 | Playwright flows from the test plan against the real backend | All flows pass |
| FE-31 | Copy review for sentence case, verbs and student-facing wording | No AI wording visible to students |

## Dependencies on the backend

| Frontend needs | Backend task |
|---|---|
| Sign in | `/auth/google`, `/me` |
| Assignments and rubric | Assignment CRUD, save and publish |
| Submissions | Upload endpoint, my-submissions |
| Review | Evaluation data in `/submissions/{id}` |
| Release and result | Release and result endpoints |

Use mock mode until each dependency lands, then switch the flag off.

## Suggested split for the frontend team

| Person | Focus |
|---|---|
| Frontend lead | Shell, auth, design system, review screen |
| Frontend 2 | Faculty wizard and rubric builder |
| Frontend 3 | Student screens and groups |
| Shared | Admin screens, tests, accessibility |
