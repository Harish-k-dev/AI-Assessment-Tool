// Single source for status labels and badge styles. Do not hard-code status colours elsewhere.
export type AssignmentStatus =
  | 'DRAFT' | 'SAVED' | 'PUBLISHED' | 'CLOSED' | 'EVALUATING' | 'EVALUATED' | 'MARKS_RELEASED';

export type SubmissionStatus =
  | 'SUBMITTED' | 'EVALUATING' | 'AI_EVALUATED' | 'FACULTY_REVIEWED' | 'RELEASED' | 'EVAL_FAILED' | 'NEEDS_MANUAL';

export type BadgeTone = 'accent' | 'secondary' | 'success' | 'warning' | 'danger' | 'neutral';

export const assignmentStatus: Record<AssignmentStatus, { label: string; tone: BadgeTone }> = {
  DRAFT:          { label: 'Draft',          tone: 'neutral' },
  SAVED:          { label: 'Saved',          tone: 'secondary' },
  PUBLISHED:      { label: 'Published',      tone: 'success' },
  CLOSED:         { label: 'Closed',         tone: 'neutral' },
  EVALUATING:     { label: 'Evaluating',     tone: 'warning' },
  EVALUATED:      { label: 'Ready to review', tone: 'secondary' },
  MARKS_RELEASED: { label: 'Marks released', tone: 'secondary' },
};

// Faculty-side labels. Students never see these.
export const submissionStatus: Record<SubmissionStatus, { label: string; tone: BadgeTone }> = {
  SUBMITTED:        { label: 'Submitted',      tone: 'neutral' },
  EVALUATING:       { label: 'Evaluating',     tone: 'warning' },
  AI_EVALUATED:     { label: 'Needs review',   tone: 'secondary' },
  FACULTY_REVIEWED: { label: 'Reviewed',       tone: 'success' },
  RELEASED:         { label: 'Released',       tone: 'success' },
  EVAL_FAILED:      { label: 'Evaluation failed', tone: 'danger' },
  NEEDS_MANUAL:     { label: 'Manual review',  tone: 'warning' },
};

// Tailwind classes per tone. Tinted background + strong text keeps contrast at AA.
export const toneClass: Record<BadgeTone, string> = {
  accent:    'bg-accent text-accent-fg',
  secondary: 'bg-secondary text-secondary-fg',
  success:   'bg-success text-success-fg',
  warning:   'bg-warning text-warning-fg',
  danger:    'bg-danger text-danger-fg',
  neutral:   'bg-border text-fg',
};
