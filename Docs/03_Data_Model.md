# Data Model

Database: PostgreSQL 16. All ids are UUIDs. All tables carry `created_at` and `updated_at` timestamps (timestamptz, UTC).

## 1. Entity overview

| Table | Purpose |
|---|---|
| users | Everyone who can sign in |
| subjects | Courses |
| faculty_subjects | Faculty teaching a subject |
| enrollments | Students in a subject |
| assignments | An assignment and its settings |
| rubric_criteria | Criteria for an assignment |
| sample_documents | Reference, good and poor samples |
| groups, group_members | Student groups for group assignments |
| submissions | One row per attempt |
| evaluations | One AI run on one submission |
| criterion_scores | Per-criterion marks and reasons |
| marks | Final marks per submission or per member |
| notifications | In-app messages |
| audit_log | Every important change |

## 2. Enumerations

| Enum | Values |
|---|---|
| user_role | ADMIN, FACULTY, STUDENT |
| assignment_type | WRITTEN, REPORT, GFORM, CODING (reserved, not built) |
| assignment_status | DRAFT, SAVED, PUBLISHED, CLOSED, EVALUATING, EVALUATED, MARKS_RELEASED |
| submission_status | SUBMITTED, EVALUATING, AI_EVALUATED, FACULTY_REVIEWED, RELEASED, EVAL_FAILED, NEEDS_MANUAL |
| sample_kind | REFERENCE_ANSWER, GOOD_SAMPLE, POOR_SAMPLE |
| eval_status | QUEUED, RUNNING, DONE, FAILED |

## 3. Schema (SQL)

```sql
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL CHECK (email LIKE '%@tce.edu' OR email LIKE '%@student.tce.edu'),
  name text NOT NULL,
  role user_role NOT NULL,
  register_no text,
  roll_no text,
  date_of_birth date,
  semester int,
  department text,
  section text,
  phone text,
  designation text,
  password_hash text,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  department text
);

CREATE TABLE faculty_subjects (
  faculty_id uuid REFERENCES users(id),
  subject_id uuid REFERENCES subjects(id),
  PRIMARY KEY (faculty_id, subject_id)
);

CREATE TABLE enrollments (
  student_id uuid REFERENCES users(id),
  subject_id uuid REFERENCES subjects(id),
  PRIMARY KEY (student_id, subject_id)
);

CREATE TABLE assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES subjects(id),
  created_by uuid NOT NULL REFERENCES users(id),
  type assignment_type NOT NULL,
  title text NOT NULL,
  instructions text,
  core_idea text,
  max_marks numeric(6,2) NOT NULL,
  deadline timestamptz,
  status assignment_status NOT NULL DEFAULT 'DRAFT',
  is_group boolean NOT NULL DEFAULT false,
  max_group_size int,
  late_penalty_per_day numeric(5,2) NOT NULL DEFAULT 0,
  late_penalty_cap numeric(5,2) NOT NULL DEFAULT 100,
  hard_cutoff_days int,
  show_ai_label boolean NOT NULL DEFAULT false,
  rubric_version int NOT NULL DEFAULT 1,
  config_json jsonb NOT NULL DEFAULT '{}'
);

CREATE TABLE rubric_criteria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  position int NOT NULL,
  name text NOT NULL,
  description text,
  max_marks numeric(6,2) NOT NULL,
  levels_json jsonb NOT NULL DEFAULT '[]'
);

CREATE TABLE sample_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  kind sample_kind NOT NULL,
  file_path text NOT NULL,
  extracted_text text
);

CREATE TABLE groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id),
  name text NOT NULL,
  created_by uuid NOT NULL REFERENCES users(id)
);

CREATE TABLE group_members (
  group_id uuid REFERENCES groups(id) ON DELETE CASCADE,
  student_id uuid REFERENCES users(id),
  assignment_id uuid NOT NULL REFERENCES assignments(id),
  PRIMARY KEY (group_id, student_id),
  UNIQUE (assignment_id, student_id)
);

CREATE TABLE submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id),
  student_id uuid REFERENCES users(id),
  group_id uuid REFERENCES groups(id),
  attempt_no int NOT NULL,
  is_latest boolean NOT NULL DEFAULT true,
  status submission_status NOT NULL DEFAULT 'SUBMITTED',
  submitted_at timestamptz NOT NULL DEFAULT now(),
  is_late boolean NOT NULL DEFAULT false,
  hours_late numeric(8,2) NOT NULL DEFAULT 0,
  file_path text,
  extracted_text text,
  extraction_quality text,
  gform_response_id text,
  CHECK (student_id IS NOT NULL OR group_id IS NOT NULL)
);

CREATE TABLE evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES submissions(id),
  rubric_version int NOT NULL,
  provider text NOT NULL,
  model text NOT NULL,
  status eval_status NOT NULL DEFAULT 'QUEUED',
  total_ai_marks numeric(6,2),
  overall_confidence numeric(3,2),
  raw_output_json jsonb,
  error text,
  started_at timestamptz,
  finished_at timestamptz
);

CREATE TABLE criterion_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evaluation_id uuid NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
  criterion_id uuid NOT NULL REFERENCES rubric_criteria(id),
  ai_marks numeric(6,2) NOT NULL,
  final_marks numeric(6,2) NOT NULL,
  reason text NOT NULL,
  evidence text,
  confidence numeric(3,2),
  flagged boolean NOT NULL DEFAULT false,
  edited_by uuid REFERENCES users(id)
);

CREATE TABLE marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES submissions(id),
  student_id uuid NOT NULL REFERENCES users(id),
  raw_total numeric(6,2) NOT NULL,
  penalty_percent numeric(5,2) NOT NULL DEFAULT 0,
  final_total numeric(6,2) NOT NULL,
  remarks text,
  released_at timestamptz,
  UNIQUE (submission_id, student_id)
);

CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  kind text NOT NULL,
  message text NOT NULL,
  link text,
  read_at timestamptz
);

CREATE TABLE audit_log (
  id bigserial PRIMARY KEY,
  actor_id uuid REFERENCES users(id),
  action text NOT NULL,
  entity text NOT NULL,
  entity_id uuid,
  before_json jsonb,
  after_json jsonb,
  at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX one_latest_per_student
  ON submissions (assignment_id, student_id) WHERE is_latest AND student_id IS NOT NULL;
CREATE UNIQUE INDEX one_latest_per_group
  ON submissions (assignment_id, group_id) WHERE is_latest AND group_id IS NOT NULL;
```

## 4. Design rules

1. `ai_marks` is never overwritten. Faculty edits go to `final_marks`.
2. A group submission has one `submissions` row and one `marks` row per member, so per-member overrides are possible.
3. When a student resubmits, the previous attempt gets `is_latest = false`. Old attempts are kept.
4. `marks.raw_total` is the sum of `final_marks`. `penalty_percent` is calculated at evaluation or release time. `final_total` is what students see.
5. `marks.released_at IS NULL` means the student must not see it.
6. `rubric_criteria` edits increment `assignments.rubric_version`.
7. Coding is a reserved enum value. No tables or code for it in v1.
