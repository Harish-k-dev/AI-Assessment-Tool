-- TCE Assignment Evaluation Platform: schema v1 (PostgreSQL 16)
-- Run once on an empty database: psql "$DATABASE_URL" -f schema.sql

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE user_role         AS ENUM ('ADMIN', 'FACULTY', 'STUDENT');
CREATE TYPE assignment_type   AS ENUM ('WRITTEN', 'REPORT', 'GFORM', 'CODING');
CREATE TYPE assignment_status AS ENUM ('DRAFT', 'SAVED', 'PUBLISHED', 'CLOSED', 'EVALUATING', 'EVALUATED', 'MARKS_RELEASED');
CREATE TYPE submission_status AS ENUM ('SUBMITTED', 'EVALUATING', 'AI_EVALUATED', 'FACULTY_REVIEWED', 'RELEASED', 'EVAL_FAILED', 'NEEDS_MANUAL');
CREATE TYPE sample_kind       AS ENUM ('REFERENCE_ANSWER', 'GOOD_SAMPLE', 'POOR_SAMPLE');
CREATE TYPE eval_status       AS ENUM ('QUEUED', 'RUNNING', 'DONE', 'FAILED');

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL CHECK (email LIKE '%@tce.edu' OR email LIKE '%@student.tce.edu'),
  name text NOT NULL,
  role user_role NOT NULL,
  register_no text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  department text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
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
  config_json jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rubric_criteria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  position int NOT NULL,
  name text NOT NULL,
  description text,
  max_marks numeric(6,2) NOT NULL,
  levels_json jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sample_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  kind sample_kind NOT NULL,
  file_path text NOT NULL,
  extracted_text text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id),
  name text NOT NULL,
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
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
  CHECK (student_id IS NOT NULL OR group_id IS NOT NULL),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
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
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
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
  edited_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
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
  UNIQUE (submission_id, student_id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  kind text NOT NULL,
  message text NOT NULL,
  link text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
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
