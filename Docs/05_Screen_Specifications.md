# Screen Specifications

Each screen lists purpose, layout, data, actions and states. Wireframes are ASCII and show structure only.

## L1 Sign in (`/login`)

```
+------------------------------------------+
|              [TCE logo]                  |
|     Assignment Evaluation Platform       |
|                                          |
|     [ Sign in with Google ]              |
|     Use your @tce.edu account            |
+------------------------------------------+
```
- Data: none. Action: Google sign-in, then `POST /auth/google`.
- States: loading (button shows "Signing in..."), error (non-TCE account shows message and link to `/denied`).

## L2 Access denied (`/denied`)
- Message: "Your account can't use this platform. Only TCE accounts added by the administrator can sign in."
- Action: Sign in with a different account.

## A1 Admin dashboard
- Counts: users by role, subjects, assignments by status. Shortcuts: Add user, Upload CSV, Manage subjects.
- Empty: "No users yet. Add users or upload a CSV."

## A2 Users
- Table: name, email, role, register number, active. Search and role filter. Row actions: Edit, Deactivate.
- Primary action: Add user.
- Validation: email must end with `@tce.edu`; duplicate email shows a field error.

## A3 CSV upload
- Steps: download template, drop file, preview, confirm.
- Columns: email, name, role, register_no.
- Row errors listed with row number. Valid rows can be imported while invalid rows are skipped, after confirmation.

## A4 Subjects and mappings
- Left: subject list. Right: selected subject with two tabs, Faculty and Students, each using `MappingEditor`.
- Primary action: Create subject (code, name, department).

## A5 Audit log
- Table with filters: actor, entity, date range. Row expands to show before and after JSON.

## F1 Faculty dashboard
```
+-----------------------------------------------------------+
| Dashboard                         [ Create assignment ]   |
| Needs your attention                                       |
|  - 2 assignments ready to review                           |
|  - 1 draft not published                                   |
| Subject: Data Structures   [filter: All statuses v]        |
| +-------------------------------------------------------+ |
| | Title | Type | Deadline | Status | Submissions        | |
| +-------------------------------------------------------+ |
+-----------------------------------------------------------+
```
- Data: `GET /assignments`. Click a row to open the overview.
- Empty: "No assignments yet. Create your first one."

## F2 Assignment wizard
```
Steps:  (1 Type) - (2 Basics) - (3 Core idea) - (4 Rubric) - (5 Samples) - (6 Settings)
+-----------------------------------------------------------+
|  Current step form                                        |
+-----------------------------------------------------------+
|  [ Back ]     [ Save draft ]            [ Next ]          |
+-----------------------------------------------------------+
```
- First "Next" creates the draft (`POST /assignments`). Later steps use `PUT`.
- Step 4 uses `RubricBuilder` with running total.
- Final step shows `ValidationChecklist`. Buttons: Save, then Publish (enabled after Save succeeds).
- Editing a published assignment reuses the wizard. A banner states "Students can already see this assignment. Rubric changes apply to the next evaluation."
- States: unsaved-changes warning, field errors, 409 conflict toast.

## Assignment overview (`/faculty/assignments/[id]`)
- Header: title, `StatusBadge`, deadline. Actions depend on status: Edit, Publish, Open evaluation, Release marks.
- Cards: instructions summary, rubric summary, submission counts (submitted, late, not submitted), group count if applicable.

## F4 Evaluation dashboard
```
+-----------------------------------------------------------+
| Case study: Sorting          [Ready to review]            |
| 82 submitted | 6 late | 9 need a look | 41 reviewed        |
| Filters: [All] [Needs review] [Flagged] [Late] [Failed]   |
| +-------------------------------------------------------+ |
| | Student | Att | Late | AI total | Status | Flags |     | |
| +-------------------------------------------------------+ |
| [ Approve 64 unflagged ]            [ Release marks ]     |
+-----------------------------------------------------------+
```
- Data: `GET /assignments/{id}/submissions`. Polls every 10 seconds while `EVALUATING`, with a progress bar "48 of 82 evaluated".
- Row click opens F5. Failed rows show a Retry action.
- States: evaluating (progress), none submitted (empty state), partial failure (banner with count).

## F5 Review submission
```
+----------------------------+------------------------------+
| Student A  (attempt 2)     | Analysis depth   AI 6  [ 6 ] |
| [PDF viewer / text toggle] | Reason: ...                  |
|                            | Evidence: "..."              |
|   document pages           | Structure        AI 9  [ 9 ] |
|                            | ...                          |
|                            | Late penalty: 5% (16 h late) |
|                            | Final total: 19.0 / 25       |
|                            | Remarks [______________]     |
|                            | [Re-run] [Approve and next]  |
+----------------------------+------------------------------+
```
- Data: `GET /submissions/{id}`. Edit: `PATCH /criterion-scores/{id}`. Approve: `POST /submissions/{id}/approve`.
- Flagged criteria have a warning icon and the label "Needs a look".
- Group submission: `MemberMarks` below the total.
- Keyboard: `J` and `K` for next and previous submission, `Enter` on a mark field to save.
- States: saving (inline "Saved" confirmation), conflict (refetch), extraction failed (banner "File could not be read. Mark manually."), no evaluation yet.
- Mobile: viewer and scores stack, with a tab switch between them.

## F6 Release confirmation
- Summary from `GET /assignments/{id}/release-summary`: total, reviewed, unreviewed, flagged.
- Warning when unreviewed count is above zero: "N submissions have not been reviewed. Their AI marks will be released as they are."
- Buttons: Cancel, Release marks (`ConfirmDialog`, tone default).
- Success: toast "Marks released" and redirect to the overview.

## S1 Student dashboard
- Sections: Due soon (next 7 days, amber chips), Subjects (cards with count of open assignments), Recently released marks.
- Empty: "Nothing due. New assignments will appear here."

## S2 Subject page
- List of `AssignmentCard`, sorted by deadline, with filter All, Open, Submitted, Past.

## S3 Assignment detail and submit
```
+-----------------------------------------------------------+
| Case study: Sorting algorithms        Due in 2d 4h        |
| Instructions ...                                          |
| Rubric summary (criteria and marks)                       |
| +---------------------------------------------------+     |
| |  Drag a PDF or DOCX here, or choose a file         |     |
| +---------------------------------------------------+     |
| [ Submit assignment ]                                     |
| Attempts: #2 today 14:05 (counts for marks), #1 ...       |
+-----------------------------------------------------------+
```
- Shows the rubric so students know how marks are awarded (criteria and maximums only, not the core idea).
- After the deadline: amber-to-danger banner "This will be marked late. A penalty of 5% per day applies, up to 30%."
- After the hard cutoff: submit disabled with "Submissions are closed."
- Group assignment: shows group status with a link to S4. Submitting without a group is blocked.
- Google Form type: button "Open form" replaces the dropzone, with a note to use your TCE email.
- States: uploading (progress), success (confirmation with time and attempt number), wrong type, too large.

## S4 Group manager
- Create group name. Add members by email (must be enrolled in the subject). Shows each member with a Remove action. Leave group.
- Locked after the deadline.

## S5 Result
```
+-----------------------------------------------------------+
| Case study: Sorting algorithms            19 / 25         |
| Criterion        | Marks   | Why                          |
| Analysis depth   | 6 / 10  | Identifies options but ...   |
| Structure        | 9 / 10  | All sections present         |
| Late penalty     | -5%     | Submitted 16 hours late      |
| Remarks: ...                                               |
+-----------------------------------------------------------+
```
- Data: `GET /me/assignments/{id}/result`. On 403, show `NotReleased`.
- Never shows AI wording, confidence or flags unless `show_ai_label` is true.
- Reasons for full marks may be short ("Fully met").

## Shared states

| State | Pattern |
|---|---|
| Loading | Skeletons shaped like the final content |
| Empty | `EmptyState` with one clear action |
| Error | `ErrorState` with Retry |
| Forbidden | "You don't have access to this page." with link home |
| Not found | "We couldn't find that." with link home |
