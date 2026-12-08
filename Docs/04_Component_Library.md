# Component Library

Build these once and reuse them everywhere. shadcn/ui primitives are the base; the components below wrap them with TCE tokens and behaviour.

## 1. Primitives (from shadcn/ui)

Button, Input, Textarea, Select, Checkbox, RadioGroup, Switch, Label, Tabs, Dialog, AlertDialog, DropdownMenu, Tooltip, Toast, Table, Badge, Skeleton, Progress, Separator, Popover, Calendar (date picker).

Button variants:

| Variant | Look | Use |
|---|---|---|
| default | `bg-primary text-primary-fg` | One main action per screen |
| secondary | `bg-secondary text-secondary-fg` | Supporting actions |
| outline | Border, transparent | Cancel, back |
| ghost | No border | Toolbar and row actions |
| destructive | `bg-danger text-danger-fg` | Delete, remove |

Sizes: sm 32 px, default 40 px, lg 48 px. Minimum touch target 40 px.

## 2. Shell components

| Component | Props | Behaviour |
|---|---|---|
| `TopBar` | `user`, `showMenuButton` | Maroon bar, logo, product name, user menu |
| `Sidebar` | `items`, `activePath` | Navy, collapses to a drawer below 1024 px |
| `PageHeader` | `title`, `status?`, `breadcrumbs?`, `action?` | Title left, one primary action right |
| `RoleGuard` | `role`, `children` | Redirects by role, skeleton while loading |
| `UserMenu` | none | Name, email, theme toggle, sign out |

## 3. Common components

| Component | Props | Notes |
|---|---|---|
| `StatusBadge` | `kind: 'assignment' or 'submission'`, `status` | Reads `lib/status.ts`. Always shows a text label |
| `DeadlineChip` | `deadline` | Shows "Due in 2d 4h", "Due soon" (amber, under 24 h) or "Late by 3h" (danger) |
| `EmptyState` | `title`, `body`, `action?` | Icon, short sentence, one action |
| `ErrorState` | `message`, `onRetry` | Says what went wrong and offers Retry |
| `LoadingRows` | `rows`, `cols` | Skeleton for tables |
| `ConfirmDialog` | `title`, `body`, `confirmLabel`, `tone`, `onConfirm` | Focus on the cancel button by default for destructive tones |
| `FileDropzone` | `accept`, `maxMb`, `onFile`, `error?` | Drag and drop plus button, keyboard operable, shows progress |
| `DataTable` | `columns`, `data`, `filters`, `onRowClick` | TanStack Table, sticky header, column sort, 25 rows per page |
| `MarksInput` | `value`, `max`, `step=0.5`, `onChange` | Number input, clamps to 0 and max, shows "/ max" |
| `FieldError` | `message` | Icon plus text in danger colour |
| `Toast` | `message`, `tone` | 4 seconds, polite live region |

## 4. Assignment components (faculty)

| Component | Description |
|---|---|
| `WizardStepper` | Six steps: Type, Basics, Core idea, Rubric, Samples, Settings. Shows completed, current, locked. Step links are clickable for completed steps |
| `TypeSelector` | Three cards: Written, Report, Google Form. Coding is not shown |
| `RubricBuilder` | Rows of criteria with name, description, max marks, levels editor. Add, remove, reorder (buttons for keyboard users, drag optional). Shows a running total against the assignment maximum, with a danger message when different |
| `LevelsEditor` | Band rows: from, to, descriptor. Warns on gaps or overlaps |
| `SamplesUploader` | Three slots: reference answer, good sample, weak sample. PDF, DOCX or TXT, up to 20 MB each |
| `SettingsForm` | Deadline (date and time), group toggle and max size, late penalty per day, penalty cap, hard cutoff days, Google Form link (Google Form type only), show AI label switch (off by default, with helper text) |
| `ValidationChecklist` | List of save requirements with a tick or cross for each, shown before Save |

## 5. Review components (faculty)

| Component | Description |
|---|---|
| `SubmissionTable` | Student or group, attempt number, late flag, AI total, status, flags. Filters: All, Needs review, Flagged, Late, Failed |
| `SubmissionViewer` | PDF viewer with page controls, or extracted text view with a toggle |
| `CriterionRow` | Criterion name, AI mark (read-only), final mark (`MarksInput`), reason, quoted evidence (clicking it scrolls the viewer to the quote when possible), flag icon |
| `PenaltyLine` | Late hours, rule applied, resulting percentage |
| `MemberMarks` | Table of group members with an optional override field each |
| `ReviewFooter` | Final total, remarks box, Approve and Next, Re-run evaluation |
| `ReleaseSummary` | Counts: total, reviewed, unreviewed, flagged, with the Release button |
| `BulkApproveBar` | "Approve N unflagged submissions" with a confirm dialog |

## 6. Student components

| Component | Description |
|---|---|
| `AssignmentCard` | Title, type label, `DeadlineChip`, submission state ("Not submitted", "Submitted, attempt 2"), link |
| `SubmitPanel` | Dropzone, selected file, Submit button, late warning with the penalty rule |
| `AttemptHistory` | List of attempts with time and file name; latest marked "Counts for marks" |
| `GroupManager` | Group name, member list, add by email, leave group |
| `ResultTable` | Criterion, awarded, maximum, reason. Penalty row. Total row |
| `NotReleased` | "Marks will appear after your faculty releases them." |

## 7. Admin components

| Component | Description |
|---|---|
| `UserForm` | Name, email (must end with `@tce.edu`), role, register number |
| `CsvUploader` | Template download link, file drop, preview of first 10 rows, per-row errors |
| `MappingEditor` | Two lists with search for assigning faculty and students to a subject |
| `AuditTable` | Time, actor, action, entity, expandable before and after |

## 8. Component rules

- Props are typed. Avoid `any`.
- Each component handles its own loading and empty state, or accepts them through props.
- No colour values inside components. Token classes only.
- Components that show student data never receive AI fields in student routes.
- Add a Vitest test for each common component and for `RubricBuilder` totals.
