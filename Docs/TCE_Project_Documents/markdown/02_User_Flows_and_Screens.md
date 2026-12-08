# User Flows and Screen List

## 1. Faculty flow: create to release

1. Sign in with a `@tce.edu` Google account. Land on the faculty dashboard.
2. Select **Create assignment**.
3. Wizard step 1: choose subject and type (Written, Report, Google Form).
4. Step 2: title, instructions, maximum marks, deadline.
5. Step 3: core idea.
6. Step 4: rubric builder (criteria, marks, level descriptors).
7. Step 5: upload samples (optional).
8. Step 6: settings: group allowed, late penalty, hard cutoff, Google Form link if applicable.
9. Select **Save draft** at any time, or **Save** (validates) then **Publish**.
10. After the deadline the status moves automatically to Closed, Evaluating, then Evaluated. Faculty get a notification.
11. Open the evaluation dashboard. Filter by flagged, unreviewed, late.
12. Open a submission. Compare the student's work with criterion scores, reasons and evidence. Edit marks. Add remarks.
13. Approve unflagged submissions in bulk.
14. Select **Release marks**. Confirm the counts of reviewed and unreviewed submissions.

## 2. Student flow: view to result

1. Sign in with a `@tce.edu` Google account.
2. Open a subject. See published assignments with deadline countdown.
3. Open an assignment. Read instructions.
4. For a group assignment: create a group or accept an invitation. Group members are chosen from students enrolled in the subject.
5. Upload the file (PDF or Word) or open the Google Form link.
6. Receive a confirmation with a timestamp and attempt number.
7. Resubmit any time before the deadline. The latest attempt counts.
8. After the deadline, late submissions show a warning with the penalty that will apply.
9. After release, open the result page: total, criterion marks, late penalty line, reasons for deductions.

## 3. Admin flow

1. Sign in. Open the admin console.
2. Create subjects.
3. Add faculty and students (form or CSV).
4. Map faculty to subjects and students to subjects.
5. View the audit log when needed.

## 4. Screen list

| ID | Screen | Role | Purpose |
|---|---|---|---|
| L1 | Sign in | All | Google sign-in, `@tce.edu` only |
| L2 | Access denied | All | Shown for non-TCE accounts or unmapped users |
| A1 | Admin dashboard | Admin | Counts and shortcuts |
| A2 | Users | Admin | List, add, edit, deactivate |
| A3 | CSV upload | Admin | Bulk add students |
| A4 | Subjects and mappings | Admin | Subjects, faculty and student mapping |
| A5 | Audit log | Admin | Searchable list of changes |
| F1 | Faculty dashboard | Faculty | Assignments by subject and status |
| F2 | Assignment wizard | Faculty | Create and edit, six steps |
| F3 | Rubric builder | Faculty | Add, edit, reorder criteria; total check |
| F4 | Evaluation dashboard | Faculty | Submissions with AI total, flags, status |
| F5 | Review submission | Faculty | Side-by-side work and criterion scores, edit and remark |
| F6 | Release confirmation | Faculty | Counts and confirm |
| S1 | Student dashboard | Student | Subjects and upcoming deadlines |
| S2 | Subject page | Student | Published assignments |
| S3 | Assignment detail and submit | Student | Instructions, upload, attempt history |
| S4 | Group manager | Student | Create group, invite, leave |
| S5 | Result | Student | Marks and reasons (after release only) |

## 5. Screen notes

**F5 Review submission**
- Left: the submitted document (PDF viewer) or extracted text.
- Right: one row per criterion with AI mark, final mark (editable), reason, quoted evidence and a flag icon.
- Bottom: late penalty line, final total, remarks box, Approve button.
- For groups: a member table with optional per-member override.

**S5 Result**
- Total out of maximum.
- Table: criterion, marks awarded, maximum, reason.
- Late penalty shown as its own row with the rule applied.
- Faculty remarks.
- No AI wording unless `show_ai_label` is on.

## 6. Empty and error states

| Situation | Message and action |
|---|---|
| No published assignments | "No assignments yet for this subject." |
| Upload wrong file type | State accepted types and the size limit |
| Upload too large | State the limit; ask to compress |
| Results not released | "Marks will appear after your faculty releases them." |
| Evaluation failed | Faculty see "Evaluation failed" with a Retry button; student sees nothing |
