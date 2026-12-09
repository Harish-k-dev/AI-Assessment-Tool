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

-- 6. A group's members and submissions must belong to the same assignment as the group.
--    (group_members.assignment_id is a deliberate copy that makes "one group per student per
--     assignment" enforceable; these keys stop the copy from ever disagreeing with the group.)
ALTER TABLE groups ADD CONSTRAINT groups_id_assignment_uq UNIQUE (id, assignment_id);
ALTER TABLE group_members ADD CONSTRAINT group_members_group_assignment_fk
  FOREIGN KEY (group_id, assignment_id) REFERENCES groups (id, assignment_id);
ALTER TABLE submissions ADD CONSTRAINT submissions_group_assignment_fk
  FOREIGN KEY (group_id, assignment_id) REFERENCES groups (id, assignment_id);

-- 7. Indexes on foreign keys and common filters (PostgreSQL does not create these automatically).
CREATE INDEX idx_assignments_subject_status ON assignments (subject_id, status);
CREATE INDEX idx_assignments_deadline_open  ON assignments (deadline) WHERE status = 'PUBLISHED';
CREATE INDEX idx_enrollments_subject        ON enrollments (subject_id);
CREATE INDEX idx_faculty_subjects_subject   ON faculty_subjects (subject_id);
CREATE INDEX idx_rubric_criteria_assignment ON rubric_criteria (assignment_id, position);
CREATE INDEX idx_submissions_assignment     ON submissions (assignment_id, status);
CREATE INDEX idx_submissions_student        ON submissions (student_id);
CREATE INDEX idx_evaluations_submission     ON evaluations (submission_id);
CREATE INDEX idx_criterion_scores_eval      ON criterion_scores (evaluation_id);
CREATE INDEX idx_marks_student              ON marks (student_id) WHERE released_at IS NOT NULL;
CREATE INDEX idx_notifications_user_unread  ON notifications (user_id, created_at DESC) WHERE read_at IS NULL;
CREATE INDEX idx_audit_entity               ON audit_log (entity, entity_id);
CREATE INDEX idx_audit_at                   ON audit_log (at DESC);

-- 8. Range checks that need no other table.
ALTER TABLE assignments
  ADD CONSTRAINT chk_assignments_max_marks CHECK (max_marks > 0),
  ADD CONSTRAINT chk_assignments_penalty_day CHECK (late_penalty_per_day BETWEEN 0 AND 100),
  ADD CONSTRAINT chk_assignments_penalty_cap CHECK (late_penalty_cap BETWEEN 0 AND 100),
  ADD CONSTRAINT chk_assignments_cutoff CHECK (hard_cutoff_days IS NULL OR hard_cutoff_days >= 0),
  ADD CONSTRAINT chk_assignments_group_size CHECK (max_group_size IS NULL OR max_group_size >= 2);
ALTER TABLE rubric_criteria ADD CONSTRAINT chk_criteria_max CHECK (max_marks >= 0);
ALTER TABLE submissions
  ADD CONSTRAINT chk_submissions_attempt CHECK (attempt_no >= 1),
  ADD CONSTRAINT chk_submissions_hours_late CHECK (hours_late >= 0);
ALTER TABLE criterion_scores
  ADD CONSTRAINT chk_scores_non_negative CHECK (ai_marks >= 0 AND final_marks >= 0);
ALTER TABLE marks
  ADD CONSTRAINT chk_marks_penalty CHECK (penalty_percent BETWEEN 0 AND 100),
  ADD CONSTRAINT chk_marks_non_negative CHECK (raw_total >= 0 AND final_total >= 0);
