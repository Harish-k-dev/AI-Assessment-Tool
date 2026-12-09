# Database Design

**Thiagarajar College of Engineering** | AI-assisted Assignment Evaluation Platform | Version 1.0

## 1. Summary

| Item | Detail |
|---|---|
| Database | PostgreSQL 16 |
| Size | 17 tables, 6 enumerations, 17 explicit indexes, plus primary keys and unique constraints |
| Domains | Identity and access, Assignment setup, Groups and submissions, Evaluation and marks, System |
| Source | `schema.sql` followed by `schema_additions.sql` (both included) |
| Verification | Both files load on PostgreSQL 16. Constraints, indexes and the queries in section 12 were run against test data and behaved as described |
| Not covered | Coding assignment tables (the enum value is reserved), similarity checks, appeals |

## 2. Design conventions

| Topic | Rule |
|---|---|
| Keys | UUID primary keys (`gen_random_uuid()`), except `audit_log` which uses a sequence |
| Time | `timestamptz`, stored in UTC. Shown in Asia/Kolkata by the frontend |
| Marks | `numeric`, never floating point. Marks use steps of 0.5 |
| Names | Plural snake_case tables, snake_case columns, UPPER_SNAKE enumeration values |
| Timestamps | Every table except link tables and the audit log has `created_at` and `updated_at`. They are hidden in the diagrams to save space |
| Deleting | Users are deactivated, not deleted. Submissions, evaluations, marks and the audit log are never deleted by the application |
| JSON | `jsonb` only for data that varies by type or is stored as a record: level descriptors, type-specific settings, raw model output, audit before and after |

## 3. Entity relationship diagrams

The next page shows the overview. The page after it shows every table with its columns on A3 landscape. Both are also supplied as PNG and SVG files, and as Mermaid and DBML text.

@@OVERVIEW@@
@@DETAILED@@
## 4. Reading the diagrams

| Symbol | Meaning |
|---|---|
| PK, FK, UQ | Primary key, foreign key, unique |
| Name followed by ? | Column can be empty |
| Line with a single bar at one end | The "one" side of a relationship |
| Line with a crow's foot and circle | The "many" side: zero, one or many rows |
| Circle next to the bar | The parent is optional (nullable foreign key) |
| Dashed line | Optional one-to-one relationship |
| "uuid to users" in the type column | Foreign key to users, not drawn to keep the diagram readable |

## 5. Domains and tables

| Domain | Tables |
|---|---|
| Identity and access | users, subjects, faculty_subjects, enrollments, google_tokens |
| Assignment setup | assignments, rubric_criteria, sample_documents |
| Groups and submissions | groups, group_members, submissions, gform_unmatched |
| Evaluation and marks | evaluations, criterion_scores, marks |
| System | notifications, audit_log |

## 6. Relationships

| Parent | Child | Column | Cardinality | Required | On delete |
|---|---|---|---|---|---|
| users | faculty_subjects | faculty_id | 1 : N | yes | no action |
| subjects | faculty_subjects | subject_id | 1 : N | yes | no action |
| users | enrollments | student_id | 1 : N | yes | no action |
| subjects | enrollments | subject_id | 1 : N | yes | no action |
| subjects | assignments | subject_id | 1 : N | yes | no action |
| users | assignments | created_by | 1 : N | yes | no action |
| assignments | rubric_criteria | assignment_id | 1 : N | yes | cascade |
| assignments | sample_documents | assignment_id | 1 : N | yes | cascade |
| assignments | groups | assignment_id | 1 : N | yes | no action |
| users | groups | created_by | 1 : N | yes | no action |
| groups | group_members | group_id | 1 : N | yes | cascade |
| users | group_members | student_id | 1 : N | yes | no action |
| assignments | group_members | assignment_id | 1 : N | yes | no action |
| assignments | submissions | assignment_id | 1 : N | yes | no action |
| users | submissions | student_id | 1 : N | no | no action |
| groups | submissions | group_id | 1 : N | no | no action |
| submissions | evaluations | submission_id | 1 : N | yes | no action |
| evaluations | criterion_scores | evaluation_id | 1 : N | yes | cascade |
| rubric_criteria | criterion_scores | criterion_id | 1 : N | yes | no action |
| users | criterion_scores | edited_by | 1 : N | no | no action |
| submissions | marks | submission_id | 1 : N | yes | no action |
| users | marks | student_id | 1 : N | yes | no action |
| users | notifications | user_id | 1 : N | yes | no action |
| users | audit_log | actor_id | 1 : N | no | no action |
| users | google_tokens | user_id | 1 : 0..1 | yes | no action |
| assignments | gform_unmatched | assignment_id | 1 : N | yes | no action |
| users | gform_unmatched | resolved_student_id | 1 : N | no | no action |
| groups | group_members | (group_id, assignment_id) | 1 : N | yes | no action |
| groups | submissions | (group_id, assignment_id) | 1 : N | no | no action |

The many-to-many relationship between users and subjects is stored twice, in `faculty_subjects` (faculty) and `enrollments` (students).

## 7. Data dictionary

### Identity and access

**users**: Everyone who can sign in. One row per person, one role each. Created by the admin.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |  |
| email | text | no |  | UQ | Must end with @tce.edu (CHECK). Sign-in key. |
| name | text | no |  | - |  |
| role | user_role | no |  | - | ADMIN, FACULTY or STUDENT. Taken from here, never from Google. |
| register_no | text | yes |  | - | College register number, students only. |
| is_active | boolean | no | true | - | False blocks sign-in. Users are deactivated, not deleted. |
| created_at | timestamptz | no | now() | - |  |
| updated_at | timestamptz | no | now() | - |  |

Check: email ends with @tce.edu.

**subjects**: Courses taught in the pilot.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |  |
| code | text | no |  | UQ |  |
| name | text | no |  | - |  |
| department | text | yes |  | - |  |
| created_at | timestamptz | no | now() | - |  |
| updated_at | timestamptz | no | now() | - |  |

**faculty_subjects**: Link table: which faculty teach which subject (many to many).

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| faculty_id | uuid | no |  | PK FK | References users. |
| subject_id | uuid | no |  | PK FK | References subjects. |

Primary key: (faculty_id, subject_id).

**enrollments**: Link table: which students are enrolled in which subject (many to many).

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| student_id | uuid | no |  | PK FK | References users. |
| subject_id | uuid | no |  | PK FK | References subjects. |

Primary key: (student_id, subject_id).

**google_tokens**: Stores a faculty member's encrypted Google refresh token so form responses can be read. At most one row per user.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| user_id | uuid | no |  | PK FK | References users. |
| refresh_token_encrypted | text | no |  | - | Encrypted at rest. Never logged. |
| scopes | text | no |  | - |  |
| created_at | timestamptz | no | now() | - |  |
| updated_at | timestamptz | no | now() | - |  |

### Assignment setup

**assignments**: An assignment: type, instructions, core idea, marks, deadline, late rules, status and type-specific settings.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |  |
| subject_id | uuid | no |  | FK | References subjects. |
| created_by | uuid | no |  | FK | References users. |
| type | assignment_type | no |  | - | WRITTEN, REPORT, GFORM. CODING is reserved and unused in v1. |
| title | text | no |  | - |  |
| instructions | text | yes |  | - |  |
| core_idea | text | yes |  | - | What a strong answer must cover. Never shown to students. |
| max_marks | numeric(6,2) | no |  | - | Total marks. Rubric criteria must add up to this. |
| deadline | timestamptz | yes |  | - |  |
| status | assignment_status | no | 'DRAFT' | - | Lifecycle state. Changed only through the state service. |
| is_group | boolean | no | false | - |  |
| max_group_size | int | yes |  | - |  |
| late_penalty_per_day | numeric(5,2) | no | 0 | - | Percent deducted per late day (0 to 100). |
| late_penalty_cap | numeric(5,2) | no | 100 | - | Largest total penalty percent (0 to 100). |
| hard_cutoff_days | int | yes |  | - | Days after the deadline when submissions stop. Null means no cutoff. |
| show_ai_label | boolean | no | false | - | Whether students see AI wording. Off by default. |
| rubric_version | int | no | 1 | - | Increases on every rubric edit. |
| config_json | jsonb | no | '{}' | - | Type-specific settings, for example Google Form id and answer key. |
| created_at | timestamptz | no | now() | - |  |
| updated_at | timestamptz | no | now() | - |  |

**rubric_criteria**: Marking criteria for an assignment, with marks and level descriptors.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |  |
| assignment_id | uuid | no |  | FK | References assignments (on delete cascade). |
| position | int | no |  | - | Display order. |
| name | text | no |  | - |  |
| description | text | yes |  | - |  |
| max_marks | numeric(6,2) | no |  | - |  |
| levels_json | jsonb | no | '[]' | - | Score bands and descriptors. |
| created_at | timestamptz | no | now() | - |  |
| updated_at | timestamptz | no | now() | - |  |

**sample_documents**: Reference answer, good sample and weak sample uploaded by faculty.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |  |
| assignment_id | uuid | no |  | FK | References assignments (on delete cascade). |
| kind | sample_kind | no |  | - |  |
| file_path | text | no |  | - |  |
| extracted_text | text | yes |  | - | Text read from the file once at upload. |
| created_at | timestamptz | no | now() | - |  |
| updated_at | timestamptz | no | now() | - |  |

### Groups and submissions

**groups**: A student group for a group assignment.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |  |
| assignment_id | uuid | no |  | FK | References assignments. |
| name | text | no |  | - |  |
| created_by | uuid | no |  | FK | References users. |
| created_at | timestamptz | no | now() | - |  |
| updated_at | timestamptz | no | now() | - |  |

**group_members**: Link table: students in a group. Repeats assignment_id so one student can be in only one group per assignment.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| group_id | uuid | no |  | PK FK | References groups (on delete cascade). |
| student_id | uuid | no |  | PK FK | References users. |
| assignment_id | uuid | no |  | FK | Copy of the group's assignment. Composite foreign key keeps it consistent. References assignments. |

Primary key: (group_id, student_id). Unique: (assignment_id, student_id).

**submissions**: One row per attempt, by a student or a group. Only the latest attempt is evaluated.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |  |
| assignment_id | uuid | no |  | FK | References assignments. |
| student_id | uuid | yes |  | FK | The student, or the member who uploaded for a group. References users. |
| group_id | uuid | yes |  | FK | Set for group submissions. Null for individual ones. References groups. |
| attempt_no | int | no |  | - | 1, 2, 3 and so on for each student or group. |
| is_latest | boolean | no | true | - | Only one latest attempt per student or group (partial unique indexes). |
| status | submission_status | no | 'SUBMITTED' | - |  |
| submitted_at | timestamptz | no | now() | - |  |
| is_late | boolean | no | false | - |  |
| hours_late | numeric(8,2) | no | 0 | - | Hours after the deadline when submitted, 0 if on time. |
| file_path | text | yes |  | - |  |
| extracted_text | text | yes |  | - |  |
| extraction_quality | text | yes |  | - | GOOD, PARTIAL or FAILED. |
| gform_response_id | text | yes |  | - | Google response id. Unique per assignment. |
| created_at | timestamptz | no | now() | - |  |
| updated_at | timestamptz | no | now() | - |  |

Check: student_id or group_id must be present.

**gform_unmatched**: Google Form responses whose email did not match an enrolled student, waiting for manual matching.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |  |
| assignment_id | uuid | no |  | FK | References assignments. |
| response_id | text | no |  | - |  |
| respondent_email | text | yes |  | - |  |
| submitted_at | timestamptz | yes |  | - |  |
| resolved_student_id | uuid | yes |  | FK | Filled when faculty match the response to a student. References users. |
| created_at | timestamptz | no | now() | - |  |

Unique: (assignment_id, response_id).

### Evaluation and marks

**evaluations**: One AI evaluation run for a submission, with the model, rubric version and raw output.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |  |
| submission_id | uuid | no |  | FK | References submissions. |
| rubric_version | int | no |  | - | Rubric version used for this run. |
| provider | text | no |  | - | AI provider name. |
| model | text | no |  | - |  |
| status | eval_status | no | 'QUEUED' | - |  |
| total_ai_marks | numeric(6,2) | yes |  | - |  |
| overall_confidence | numeric(3,2) | yes |  | - |  |
| raw_output_json | jsonb | yes |  | - | Model output kept for audit. Not shown to students. |
| error | text | yes |  | - |  |
| started_at | timestamptz | yes |  | - |  |
| finished_at | timestamptz | yes |  | - |  |
| created_at | timestamptz | no | now() | - |  |
| updated_at | timestamptz | no | now() | - |  |

**criterion_scores**: Marks, reason and evidence for each criterion in an evaluation. Keeps the AI mark and the final mark apart.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |  |
| evaluation_id | uuid | no |  | FK | References evaluations (on delete cascade). |
| criterion_id | uuid | no |  | FK | References rubric_criteria. |
| ai_marks | numeric(6,2) | no |  | - | The model's mark. Never overwritten. |
| final_marks | numeric(6,2) | no |  | - | Faculty-approved mark. Starts equal to ai_marks. |
| reason | text | no |  | - | Shown to students after release. Required. |
| evidence | text | yes |  | - | Short quote from the student's text. |
| confidence | numeric(3,2) | yes |  | - |  |
| flagged | boolean | no | false | - | True when confidence is low or evidence was not found. |
| edited_by | uuid | yes |  | FK | References users. |
| created_at | timestamptz | no | now() | - |  |
| updated_at | timestamptz | no | now() | - |  |

**marks**: Final marks for each student on a submission, with late penalty and release time.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |  |
| submission_id | uuid | no |  | FK | References submissions. |
| student_id | uuid | no |  | FK | References users. |
| raw_total | numeric(6,2) | no |  | - | Sum of final_marks before penalty. |
| penalty_percent | numeric(5,2) | no | 0 | - | Late penalty applied (0 to 100). |
| final_total | numeric(6,2) | no |  | - | Marks the student sees after release. |
| remarks | text | yes |  | - |  |
| released_at | timestamptz | yes |  | - | Null means hidden from the student. |
| created_at | timestamptz | no | now() | - |  |
| updated_at | timestamptz | no | now() | - |  |
| is_overridden | boolean | no | false | - | True when faculty set this member's total by hand. Recalculation skips it. |

Unique: (submission_id, student_id).

### System

**notifications**: In-app messages for users.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | PK |  |
| user_id | uuid | no |  | FK | References users. |
| kind | text | no |  | - |  |
| message | text | no |  | - |  |
| link | text | yes |  | - |  |
| read_at | timestamptz | yes |  | - |  |
| created_at | timestamptz | no | now() | - |  |
| updated_at | timestamptz | no | now() | - |  |

**audit_log**: Append-only record of important changes.

| Column | Type | Null | Default | Key | Notes |
|---|---|---|---|---|---|
| id | bigserial | no | auto-increment | PK |  |
| actor_id | uuid | yes |  | FK | References users. |
| action | text | no |  | - |  |
| entity | text | no |  | - |  |
| entity_id | uuid | yes |  | - |  |
| before_json | jsonb | yes |  | - | State before the change. |
| after_json | jsonb | yes |  | - | State after the change. |
| at | timestamptz | no | now() | - |  |

## 8. Enumerations

| Enumeration | Values |
|---|---|
| user_role | ADMIN, FACULTY, STUDENT |
| assignment_type | WRITTEN, REPORT, GFORM, CODING |
| assignment_status | DRAFT, SAVED, PUBLISHED, CLOSED, EVALUATING, EVALUATED, MARKS_RELEASED |
| submission_status | SUBMITTED, EVALUATING, AI_EVALUATED, FACULTY_REVIEWED, RELEASED, EVAL_FAILED, NEEDS_MANUAL |
| sample_kind | REFERENCE_ANSWER, GOOD_SAMPLE, POOR_SAMPLE |
| eval_status | QUEUED, RUNNING, DONE, FAILED |

## 9. Indexes

| Index | Table | Columns | Type | Purpose |
|---|---|---|---|---|
| one_latest_per_student | submissions | assignment_id, student_id | unique, partial | At most one latest attempt per student per assignment |
| one_latest_per_group | submissions | assignment_id, group_id | unique, partial | At most one latest attempt per group per assignment |
| one_active_eval | evaluations | submission_id, rubric_version | unique, partial | No duplicate queued, running or finished evaluation for the same submission and rubric version |
| one_submission_per_gform_response | submissions | assignment_id, gform_response_id | unique, partial | A Google Form response is imported once |
| idx_assignments_subject_status | assignments | subject_id, status | plain | Dashboard lists by subject and status |
| idx_assignments_deadline_open | assignments | deadline | partial | Scheduler finds published assignments past deadline |
| idx_enrollments_subject | enrollments | subject_id | plain | Students in a subject |
| idx_faculty_subjects_subject | faculty_subjects | subject_id | plain | Faculty in a subject |
| idx_rubric_criteria_assignment | rubric_criteria | assignment_id, position | plain | Rubric in display order |
| idx_submissions_assignment | submissions | assignment_id, status | plain | Evaluation dashboard filters |
| idx_submissions_student | submissions | student_id | plain | A student's submissions |
| idx_evaluations_submission | evaluations | submission_id | plain | Latest evaluation for a submission |
| idx_criterion_scores_eval | criterion_scores | evaluation_id | plain | Scores for an evaluation |
| idx_marks_student | marks | student_id | partial | Student result lookups (released rows only) |
| idx_notifications_user_unread | notifications | user_id, created_at | partial | Unread notification list |
| idx_audit_entity | audit_log | entity, entity_id | plain | History of one record |
| idx_audit_at | audit_log | at | plain | Newest audit entries first |

Range checks are listed in section 11. Primary keys and unique constraints create their own indexes.

## 10. Design decisions

| Decision | Reason |
|---|---|
| Separate `ai_marks` and `final_marks` | Keeps the AI's original judgement. Allows measuring how often faculty change marks |
| `marks` separate from `criterion_scores` | Marks are per student. A group submission has one set of scores and a marks row per member |
| `marks.released_at` | One column decides what a student can see. Student queries filter on it |
| `is_overridden` on marks | A per-member override survives recalculation after faculty edit a criterion |
| Every attempt kept, `is_latest` flag | Full history, with partial unique indexes guaranteeing a single latest attempt |
| `group_members.assignment_id` | Lets a plain unique key enforce one group per student per assignment. Composite foreign keys keep it consistent with the group |
| `evaluations` kept after re-run | History of runs. A partial unique index blocks duplicate active runs only |
| `rubric_version` on assignments and evaluations | Rubric is editable at any time, so each evaluation records which version it used |
| Criteria that have scores cannot be deleted | `criterion_scores.criterion_id` has no cascade, so deletion is refused |
| Link tables for faculty and students | Many-to-many between users and subjects |
| Google tables separate | Tokens and unmatched responses are only needed for the Google Form type |
| Foreign key indexes added | PostgreSQL does not create them automatically |

## 11. What the database enforces and what the application enforces

| Rule | Database | Application |
|---|---|---|
| Only @tce.edu emails | Check constraint | Google token check |
| One latest attempt per student or group | Partial unique indexes | Sets and clears `is_latest` |
| A submission has a student or a group | Check constraint | |
| One group per student per assignment | Unique key | Group size limit, enrolment check |
| Group and submission belong to one assignment | Composite foreign keys | |
| No duplicate active evaluation | Partial unique index | Idempotent tasks |
| Google response imported once | Partial unique index | Matching and lateness |
| Penalty and cap between 0 and 100, marks above 0 | Check constraints | Form validation |
| Rubric marks add up to assignment marks | | Save validation |
| A criterion score is not above the criterion maximum | | Normalizer and marks service |
| Valid status changes | | State service |
| Marks hidden until release | `released_at` column | Every student query filters on it |
| Student is enrolled in the subject | | Permission helpers |
| Audit row for each change | | Written in the same transaction |


## 12. Key queries (verified)

Each query was run on PostgreSQL 16 with test data. `:student_id` and `:assignment_id` are parameters.

### Q1. Student result (only released marks)

Returns nothing until `released_at` is set. Uses `final_marks`, never `ai_marks`.

```sql
WITH cur AS (
  SELECT DISTINCT ON (submission_id) id, submission_id
  FROM evaluations WHERE status = 'DONE'
  ORDER BY submission_id, finished_at DESC NULLS LAST, started_at DESC NULLS LAST)
SELECT rc.position, rc.name, cs.final_marks, rc.max_marks, cs.reason, m.penalty_percent, m.final_total
FROM marks m
JOIN submissions s ON s.id = m.submission_id AND s.is_latest
JOIN cur ON cur.submission_id = s.id
JOIN criterion_scores cs ON cs.evaluation_id = cur.id
JOIN rubric_criteria rc ON rc.id = cs.criterion_id
WHERE m.student_id = :student_id
  AND s.assignment_id = :assignment_id
  AND m.released_at IS NOT NULL
ORDER BY rc.position;
```

### Q2. Faculty evaluation list

Latest attempt per student or group with AI total and number of flagged criteria.

```sql
SELECT s.id::text AS submission, COALESCE(g.name, u.name) AS who, s.attempt_no, s.is_late, s.status,
       ev.total_ai_marks, COUNT(cs.id) FILTER (WHERE cs.flagged) AS flagged
FROM submissions s
LEFT JOIN users u ON u.id = s.student_id AND s.group_id IS NULL
LEFT JOIN groups g ON g.id = s.group_id
LEFT JOIN LATERAL (SELECT e.id, e.total_ai_marks FROM evaluations e
                   WHERE e.submission_id = s.id AND e.status = 'DONE'
                   ORDER BY e.finished_at DESC NULLS LAST LIMIT 1) ev ON true
LEFT JOIN criterion_scores cs ON cs.evaluation_id = ev.id
WHERE s.assignment_id = :assignment_id AND s.is_latest
GROUP BY s.id, g.name, u.name, s.attempt_no, s.is_late, s.status, ev.total_ai_marks
ORDER BY who;
```

### Q3. Scheduler claim

Claims each assignment once. A second run returns no rows.

```sql
UPDATE assignments SET status = 'CLOSED'
WHERE status = 'PUBLISHED'
  AND deadline + make_interval(days => COALESCE(hard_cutoff_days, 0)) <= now()
RETURNING title, status;
```

### Q4. Release summary

Counts shown before faculty release marks.

```sql
SELECT COUNT(*) AS latest_submissions,
       COUNT(*) FILTER (WHERE s.status IN ('FACULTY_REVIEWED','RELEASED')) AS reviewed,
       COUNT(*) FILTER (WHERE s.status IN ('AI_EVALUATED','NEEDS_MANUAL')) AS unreviewed,
       COUNT(*) FILTER (WHERE s.status IN ('EVAL_FAILED','NEEDS_MANUAL')) AS failed_or_manual,
       COUNT(DISTINCT s.id) FILTER (WHERE EXISTS (
         SELECT 1 FROM criterion_scores cs JOIN evaluations e ON e.id = cs.evaluation_id
         WHERE e.submission_id = s.id AND cs.flagged)) AS with_flags
FROM submissions s
WHERE s.assignment_id = :assignment_id AND s.is_latest;
```

### Q5. Students with no submission

Includes members of a group that has submitted.

```sql
SELECT u.name
FROM assignments a
JOIN enrollments en ON en.subject_id = a.subject_id
JOIN users u ON u.id = en.student_id
WHERE a.id = :assignment_id
  AND NOT EXISTS (
    SELECT 1 FROM submissions s
    WHERE s.assignment_id = a.id AND s.is_latest
      AND (s.student_id = u.id OR s.group_id IN (
            SELECT gm.group_id FROM group_members gm
            WHERE gm.student_id = u.id AND gm.assignment_id = a.id)));
```

## 13. Data handling notes

- **Student files** are stored on disk under server-generated keys. The database stores only the key.
- **Extracted text** is stored on the submission so it can be shown and re-evaluated without re-reading the file.
- **Raw model output** is stored on the evaluation for audit and is never sent to students.
- **Audit log** is append-only: no update or delete is exposed.
- **Retention** is not yet decided. Define a period before the system leaves the local pilot.

## 14. Changes from the first data model document

| Change | Why |
|---|---|
| `CREATE TYPE` statements added | The first SQL block used enumerations without defining them |
| `marks.is_overridden` | Per-member overrides must survive recalculation |
| Unique index on active evaluations | Prevents duplicate evaluation jobs |
| `google_tokens`, `gform_unmatched` and a unique index on Google response ids | Needed by the Google Form integration |
| Composite foreign keys to `groups` | A group's members and submissions could otherwise point at a different assignment |
| 13 indexes on foreign keys and filters | Performance for dashboards, scheduler and results |
| Range checks on marks, penalties and attempt numbers | Reject impossible values at the source |
