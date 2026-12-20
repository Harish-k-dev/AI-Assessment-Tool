-- Additions found while specifying the backend. Run after schema.sql.
-- Also update docs/03_Data_Model.md so the document stays the source of truth.

-- 1. Per-member mark overrides in group submissions must survive recalculation.
ALTER TABLE marks ADD COLUMN is_overridden boolean NOT NULL DEFAULT false;

-- 2. At most one active evaluation per submission and rubric version (idempotent queueing).
CREATE UNIQUE INDEX one_active_eval
  ON evaluations (submission_id, rubric_version)
  WHERE status IN ('QUEUED', 'RUNNING', 'DONE');

-- 3. Google Forms: faculty authorise read access to their own forms.
CREATE TABLE google_tokens (
  user_id uuid PRIMARY KEY REFERENCES users(id),
  refresh_token_encrypted text NOT NULL,
  scopes text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Form responses whose email did not match an enrolled student.
CREATE TABLE gform_unmatched (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id),
  response_id text NOT NULL,
  respondent_email text,
  submitted_at timestamptz,
  resolved_student_id uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assignment_id, response_id)
);

-- 5. Imported form responses must not be imported twice.
CREATE UNIQUE INDEX one_submission_per_gform_response
  ON submissions (assignment_id, gform_response_id) WHERE gform_response_id IS NOT NULL;

-- 6. Student and faculty profile fields on users.
ALTER TABLE users ADD COLUMN IF NOT EXISTS roll_no text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS date_of_birth date;
ALTER TABLE users ADD COLUMN IF NOT EXISTS semester int;
ALTER TABLE users ADD COLUMN IF NOT EXISTS department text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS section text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS designation text;

-- 7. Allow @student.tce.edu alongside @tce.edu in users email constraint.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_tce_check;
ALTER TABLE users ADD CONSTRAINT users_email_tce_check
  CHECK (email LIKE '%@tce.edu' OR email LIKE '%@student.tce.edu');
