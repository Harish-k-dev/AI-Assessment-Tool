# Business Logic Services

Step-by-step behaviour for the rules that are easy to get wrong. Each service function runs in one database transaction and writes an audit row when it changes marks, status or rubric.

## 1. Assignment service

**create(user, payload)**
1. Check `teaches_subject`.
2. Insert with status DRAFT, `rubric_version = 1`.
3. Audit `assignment.create`.

**update(user, id, payload)**
1. Check ownership. Reject if status is MARKS_RELEASED.
2. Update fields. If status is SAVED and the result no longer passes `validate_for_save`, move it back to DRAFT through `transition`.

**replace_rubric(user, id, criteria)**
1. Replace all `rubric_criteria` rows for the assignment, keeping each row's id where the name matches so old scores stay linked.
2. Increment `rubric_version`.
3. Audit with before and after.
4. If evaluations exist, return `rubric_changed_since_evaluation: true` so the frontend can offer Re-evaluate.

Criteria that are removed but already have `criterion_scores` are not deleted. Mark them inactive by renaming with a suffix `(removed)` and `max_marks = 0`, or reject the removal with a clear message. Choose rejection for v1: "This criterion has scores. Re-evaluate first."

**save(user, id)**: run `validate_for_save`. If problems exist return 400 with the list. Otherwise transition DRAFT to SAVED.

**publish(user, id)**: require SAVED, revalidate, transition to PUBLISHED, audit.

## 2. Submission service

**submit(student, assignment_id, file)**
1. Load the assignment. Check it is PUBLISHED or CLOSED and the student may see it.
2. Check `accepts_submission(now, deadline, hard_cutoff_days)`. If false return 409 `SUBMISSIONS_CLOSED`.
3. Group assignment: find the student's group for this assignment. If none, return 409 `GROUP_REQUIRED`. The submitter is the group; `student_id` is stored as the submitting member and `group_id` is set.
4. Validate the file (see Auth and Security section 4).
5. Compute `hours_late` and `is_late` from `now` (server clock).
6. Next `attempt_no` = highest existing for this student or group, plus 1.
7. Set the previous latest attempt to `is_latest = false`.
8. Save the file under the key `{assignment_id}/{submission_id}/{attempt_no}.{ext}`.
9. Insert the submission with status SUBMITTED, `is_latest = true`.
10. If the assignment is already CLOSED or EVALUATING or EVALUATED (a late submission after evaluation began), enqueue an evaluation job for this submission only.
11. Return attempt number, timestamp and whether it is late.

The two unique partial indexes (`one_latest_per_student`, `one_latest_per_group`) protect against two simultaneous uploads. On a unique violation, retry once.

**Late rule reminder:** a late resubmission replaces the previous attempt as the latest one. Its own `hours_late` is used for the penalty.

## 3. Group service

| Action | Rules |
|---|---|
| create_group | Assignment must be a group assignment and not yet past its deadline. Creator becomes a member. Creator must not already be in a group for this assignment |
| add_member | Member email must belong to a student enrolled in the subject and not in another group for this assignment. Group size must not exceed `max_group_size` |
| remove_member | Before the deadline only. A member can remove themselves. Removing the last member deletes the group if it has no submissions |

The `UNIQUE (assignment_id, student_id)` constraint on `group_members` enforces one group per student per assignment.

## 4. Marks service

The `marks` table has one row per student per submission.

**create_marks_for_submission(submission)** after evaluation finishes:
1. Members: the student, or all members of the group.
2. `raw_total` = sum of `final_marks` from the latest evaluation's criterion scores.
3. `penalty_percent` = `penalty_percent(hours_late, per_day, cap)`.
4. `final_total` = `apply_penalty(raw_total, penalty_percent)`.
5. Upsert one row per member. Do not touch rows where `is_overridden = true`.

**recalculate(submission)** after a faculty edit of a criterion score: same as above, again skipping overridden rows.

**override_member(faculty, submission, student_id, final_total, reason)**:
1. Group submissions only.
2. Set `final_total`, `is_overridden = true`. Audit with the reason.
3. `raw_total` and `penalty_percent` stay as they were for reference.

**release(faculty, assignment)**:
1. Require status EVALUATED.
2. In one transaction set `released_at = now()` for every marks row of latest submissions, set those submissions to RELEASED (through `transition`), and move the assignment to MARKS_RELEASED.
3. Submissions in NEEDS_MANUAL or EVAL_FAILED with no marks row are counted in the summary and are released only if faculty gave them marks. Otherwise they stay unreleased; the response lists them.
4. Create a notification for every student with a released mark.
5. Audit `assignment.release` with counts.

**release_summary(assignment)** returns: total latest submissions, reviewed, unreviewed, flagged, failed or manual with no marks.

Editing marks after release: allowed for faculty; the edit resets `released_at` for that row and requires a new release. Return a warning in the response.

## 5. Review service

**edit_criterion_score(faculty, score_id, final_marks, reason?)**
1. Check ownership through the assignment's subject.
2. Validate `0 <= final_marks <= criterion max`, step 0.5.
3. Update `final_marks` and `edited_by`. Leave `ai_marks` unchanged.
4. Audit before and after.
5. Call `marks.recalculate`.
6. Return the new totals.

**approve(faculty, submission)**: transition to FACULTY_REVIEWED. Audit.

**approve_unflagged(faculty, assignment)**: for all latest submissions in AI_EVALUATED with no flagged criterion, approve in one transaction. Return the count.

**re_evaluate(faculty, submission)**: transition to EVALUATING, enqueue a job. Keep the old evaluation row for history; the new one becomes current. Faculty edits made earlier are lost for criteria the new run rescored, so warn in the response and the UI.

## 6. Scheduler service

`check_deadlines()` runs every 60 seconds:

```sql
UPDATE assignments
SET status = 'CLOSED'
WHERE status = 'PUBLISHED'
  AND deadline + make_interval(days => COALESCE(hard_cutoff_days, 0)) <= now()
RETURNING id;
```

For each returned id, in the same transaction:
1. Move the assignment to EVALUATING (through `transition`, CLOSED then EVALUATING).
2. Find latest submissions in SUBMITTED.
3. Insert one `evaluations` row each with status QUEUED (the unique index prevents duplicates) and enqueue `evaluate_submission`.
4. For GFORM assignments, first enqueue `import_gform`, which creates the submissions and then queues the evaluations.
5. If there are no submissions, move straight to EVALUATED.

The conditional UPDATE is the claim: two scheduler runs cannot both pick the same assignment.

`finish_if_done(assignment_id)` runs at the end of every evaluation task: if no latest submission is SUBMITTED or EVALUATING, move the assignment to EVALUATED and notify the faculty.

## 7. Notifications

| Event | Recipient | Message |
|---|---|---|
| Assignment published | Enrolled students | "New assignment: {title}, due {date}" |
| Evaluation finished | Faculty | "{title} is ready to review" |
| Marks released | Each student | "Marks are available for {title}" |
| Evaluation failures | Faculty | "{n} submissions need manual review" |

In-app only for v1. Email is a later addition.

## 8. Audit

`write_audit(db, actor_id, action, entity, entity_id, before, after)` is called inside the same transaction as the change. Actions use the form `entity.verb`: `assignment.publish`, `criterion_score.edit`, `marks.override`, `assignment.release`, `user.create`, `rubric.replace`.
