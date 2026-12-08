# State Machine Specification

## 1. Assignment states

```
DRAFT -> SAVED -> PUBLISHED -> CLOSED -> EVALUATING -> EVALUATED -> MARKS_RELEASED
```

| State | Meaning | Visible to students | Editable by faculty |
|---|---|---|---|
| DRAFT | Incomplete | No | Everything |
| SAVED | Passed validation | No | Everything |
| PUBLISHED | Open for submission | Yes | Everything (rubric is not locked) |
| CLOSED | Deadline passed, no more on-time work | Yes | Rubric, remarks |
| EVALUATING | Evaluation jobs running | Yes | Rubric |
| EVALUATED | AI marks ready for review | Yes | Marks, rubric |
| MARKS_RELEASED | Students can see marks | Yes | Marks (edits require re-release) |

### Transitions

| From | To | Trigger | Actor | Guard |
|---|---|---|---|---|
| DRAFT | SAVED | Save | Faculty | Title, core idea, deadline in the future, rubric criteria exist, sum of criteria marks equals max marks |
| SAVED | DRAFT | Edit | Faculty | Automatic when a required field becomes invalid |
| SAVED | PUBLISHED | Publish | Faculty | Still passes validation |
| PUBLISHED | CLOSED | Deadline reached | Scheduler | `now >= deadline` |
| CLOSED | EVALUATING | Jobs queued | System | At least one submission, or zero (then go straight to EVALUATED) |
| EVALUATING | EVALUATED | All jobs finished | System | Every submission is AI_EVALUATED, EVAL_FAILED or NEEDS_MANUAL |
| EVALUATED | MARKS_RELEASED | Release | Faculty | Confirmation shown with reviewed and unreviewed counts |

Late submissions: if `hard_cutoff_days` is set, the assignment stays open to late submissions until `deadline + hard_cutoff_days`. Evaluation starts after that cutoff. If no cutoff is set, evaluation starts at the deadline and any later submission is queued individually and marked late.

## 2. Submission states

```
SUBMITTED -> EVALUATING -> AI_EVALUATED -> FACULTY_REVIEWED -> RELEASED
                  |              
                  +-> EVAL_FAILED
                  +-> NEEDS_MANUAL
```

| From | To | Trigger | Actor |
|---|---|---|---|
| (new) | SUBMITTED | Student uploads | Student |
| SUBMITTED | EVALUATING | Job starts | Worker |
| EVALUATING | AI_EVALUATED | All criteria scored | Worker |
| EVALUATING | EVAL_FAILED | Retries exhausted | Worker |
| EVALUATING | NEEDS_MANUAL | Unreadable file or low confidence overall | Worker |
| EVAL_FAILED | EVALUATING | Retry | Faculty |
| AI_EVALUATED / NEEDS_MANUAL | FACULTY_REVIEWED | Approve or edit | Faculty |
| FACULTY_REVIEWED | RELEASED | Assignment released | System |
| any evaluated state | EVALUATING | Re-run AI | Faculty |

Rule: an older attempt (`is_latest = false`) never enters EVALUATING.

## 3. Late penalty

```
hours_late   = max(0, submitted_at - deadline) in hours
days_late    = ceil(hours_late / 24)
penalty_pct  = min(late_penalty_cap, late_penalty_per_day * days_late)
final_total  = round(raw_total * (1 - penalty_pct / 100), 2)
```

Example: deadline Monday 17:00, submitted Tuesday 09:00 (16 hours late), 5 percent per day, cap 30. `days_late = 1`, penalty 5 percent. Raw 20 becomes 19.00.

## 4. Visibility rules

| Data | Student | Faculty (own subject) | Admin |
|---|---|---|---|
| Own submission | Yes | Yes | Yes |
| Other students' submissions | No | Yes | Yes |
| AI marks and reasons | Only after release, as final marks | Yes | Yes |
| Marks before release | Never | Yes | Yes |

## 5. Scheduler behaviour

- A scheduler job runs every minute and finds PUBLISHED assignments past their deadline (plus cutoff).
- Transitions are idempotent: running twice must not queue duplicate evaluations.
- Use a database row lock or an `UPDATE ... WHERE status = 'PUBLISHED'` check to claim an assignment.

## 6. Required tests

1. Publishing an invalid assignment is rejected.
2. Students cannot see DRAFT or SAVED assignments.
3. Resubmission before the deadline flips `is_latest`.
4. Late submission is flagged with correct hours and penalty.
5. The scheduler queues exactly one job per latest submission.
6. Results endpoint returns 403 until release.
7. Editing a score writes an audit log row with before and after.
