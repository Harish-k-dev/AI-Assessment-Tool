-- Verified on PostgreSQL 16 against test data. Parameters: :student_id, :assignment_id (psql variables).

-- Q1. Student result (only released marks)
-- Returns nothing until `released_at` is set. Uses `final_marks`, never `ai_marks`.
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

-- Q2. Faculty evaluation list
-- Latest attempt per student or group with AI total and number of flagged criteria.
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

-- Q3. Scheduler claim
-- Claims each assignment once. A second run returns no rows.
UPDATE assignments SET status = 'CLOSED'
WHERE status = 'PUBLISHED'
  AND deadline + make_interval(days => COALESCE(hard_cutoff_days, 0)) <= now()
RETURNING title, status;

-- Q4. Release summary
-- Counts shown before faculty release marks.
SELECT COUNT(*) AS latest_submissions,
       COUNT(*) FILTER (WHERE s.status IN ('FACULTY_REVIEWED','RELEASED')) AS reviewed,
       COUNT(*) FILTER (WHERE s.status IN ('AI_EVALUATED','NEEDS_MANUAL')) AS unreviewed,
       COUNT(*) FILTER (WHERE s.status IN ('EVAL_FAILED','NEEDS_MANUAL')) AS failed_or_manual,
       COUNT(DISTINCT s.id) FILTER (WHERE EXISTS (
         SELECT 1 FROM criterion_scores cs JOIN evaluations e ON e.id = cs.evaluation_id
         WHERE e.submission_id = s.id AND cs.flagged)) AS with_flags
FROM submissions s
WHERE s.assignment_id = :assignment_id AND s.is_latest;

-- Q5. Students with no submission
-- Includes members of a group that has submitted.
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
