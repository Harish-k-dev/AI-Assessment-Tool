import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  ClipboardCheck,
  FileText,
  PlusCircle,
  User,
} from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime } from '@/format';
import type {
  FacultyAssignmentOut,
  FacultySubmissionListItem,
} from '@/lib/queries/faculty';
import type { SubmissionStatus } from '@/status';

export interface FacultyActivityItem {
  submission: FacultySubmissionListItem;
  assignment: FacultyAssignmentOut;
}

const PROGRESS_TONE_BAR = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  secondary: 'bg-secondary',
  primary: 'bg-primary',
} as const;

function DistributionRow({
  label,
  count,
  total,
  tone,
}: {
  label: string;
  count: number;
  total: number;
  tone: keyof typeof PROGRESS_TONE_BAR;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-fg">{label}</span>
        <span className="tabular-nums text-muted-fg">
          {count} ({pct}%)
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-bg"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${PROGRESS_TONE_BAR[tone]}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function FacultyQuickActions({
  reviewAssignmentId,
}: {
  reviewAssignmentId?: string;
}) {
  const actions = [
    {
      label: 'Create assignment',
      href: '/faculty/assignments/new',
      icon: PlusCircle,
      description: 'Configure rubric, deadline, and rules',
    },
    reviewAssignmentId
      ? {
          label: 'Review submissions',
          href: `/faculty/assignments/${reviewAssignmentId}/evaluation`,
          icon: ClipboardCheck,
          description: 'Open latest assignment with submissions',
        }
      : null,
    {
      label: 'View all assignments',
      href: '/faculty?status=ALL',
      icon: FileText,
      description: 'Browse drafts, published, and released work',
    },
    {
      label: 'Update my profile',
      href: '/faculty/profile',
      icon: User,
      description: 'Manage your faculty account details',
    },
  ].filter(Boolean) as {
    label: string;
    href: string;
    icon: typeof PlusCircle;
    description: string;
  }[];

  return (
    <section
      aria-labelledby="faculty-quick-actions-heading"
      className="rounded-xl border border-border bg-surface p-5 shadow-sm"
    >
      <h2
        id="faculty-quick-actions-heading"
        className="font-heading text-base font-semibold text-secondary"
      >
        Quick actions
      </h2>
      <div className="mt-3 space-y-2">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className="group flex items-center gap-3 rounded-lg border border-border bg-bg/50 px-3.5 py-2.5 transition-colors hover:border-primary/40 hover:bg-surface"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-fg group-hover:text-primary transition-colors">
                  {action.label}
                </span>
                <span className="block truncate text-xs text-muted-fg">
                  {action.description}
                </span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-muted-fg transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function FacultyInsightsPanel({
  assignments,
  submissions,
}: {
  assignments: FacultyAssignmentOut[];
  submissions: FacultySubmissionListItem[];
}) {
  const totalAssignments = assignments.length;
  const draftSavedCount = assignments.filter(
    (a) => a.status === 'DRAFT' || a.status === 'SAVED'
  ).length;
  const publishedCount = assignments.filter((a) => a.status === 'PUBLISHED').length;
  const evaluatingCount = assignments.filter(
    (a) => a.status === 'CLOSED' || a.status === 'EVALUATING' || a.status === 'EVALUATED'
  ).length;
  const releasedCount = assignments.filter((a) => a.status === 'MARKS_RELEASED').length;

  const totalSubs = submissions.length;
  const reviewedCount = submissions.filter(
    (s) => s.status === 'FACULTY_REVIEWED' || s.status === 'RELEASED'
  ).length;
  const pendingReviewCount = submissions.filter(
    (s) => s.status === 'AI_EVALUATED' || s.status === 'SUBMITTED' || s.status === 'EVALUATING'
  ).length;
  const attentionCount = submissions.filter(
    (s) => s.status === 'NEEDS_MANUAL' || s.status === 'EVAL_FAILED'
  ).length;

  return (
    <section
      aria-labelledby="faculty-insights-heading"
      className="rounded-xl border border-border bg-surface p-5 shadow-sm space-y-5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="faculty-insights-heading"
          className="font-heading text-base font-semibold text-secondary"
        >
          Performance insights
        </h2>
        <span className="text-xs text-muted-fg tabular-nums">{totalAssignments} total</span>
      </div>

      {totalAssignments === 0 ? (
        <p className="text-sm text-muted-fg">
          Create your first assignment to see status and evaluation progress here.
        </p>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-fg">Assignment status</p>
          <DistributionRow
            label="Draft & saved"
            count={draftSavedCount}
            total={totalAssignments}
            tone="secondary"
          />
          <DistributionRow
            label="Published"
            count={publishedCount}
            total={totalAssignments}
            tone="primary"
          />
          <DistributionRow
            label="In evaluation & review"
            count={evaluatingCount}
            total={totalAssignments}
            tone="warning"
          />
          <DistributionRow
            label="Marks released"
            count={releasedCount}
            total={totalAssignments}
            tone="success"
          />
        </div>
      )}

      {totalSubs > 0 ? (
        <div className="space-y-3 border-t border-border pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-medium text-muted-fg">Submission progress</p>
            <span className="text-xs text-muted-fg tabular-nums">{totalSubs} received</span>
          </div>
          <DistributionRow
            label="Reviewed & released"
            count={reviewedCount}
            total={totalSubs}
            tone="success"
          />
          <DistributionRow
            label="Pending review"
            count={pendingReviewCount}
            total={totalSubs}
            tone="secondary"
          />
          {attentionCount > 0 ? (
            <DistributionRow
              label="Manual review or failed"
              count={attentionCount}
              total={totalSubs}
              tone="danger"
            />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export function FacultyRecentActivity({
  activity,
}: {
  activity: FacultyActivityItem[];
}) {
  return (
    <section
      aria-labelledby="faculty-activity-heading"
      className="rounded-xl border border-border bg-surface p-5 shadow-sm"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="faculty-activity-heading"
          className="font-heading text-base font-semibold text-secondary"
        >
          Recent submission activity
        </h2>
        <span className="text-xs text-muted-fg tabular-nums">{activity.length} total</span>
      </div>

      {activity.length === 0 ? (
        <p className="mt-3 text-sm text-muted-fg">
          Student submissions will appear here once assignments receive entries.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {activity.slice(0, 6).map(({ submission, assignment }) => {
            const label =
              submission.student_name ??
              submission.register_no ??
              'Student submission';
            const flagged = submission.flagged_count ?? 0;

            return (
              <li key={submission.id} className="py-3 first:pt-1 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/faculty/assignments/${assignment.id}/submissions/${submission.id}`}
                      className="block truncate text-sm font-medium text-fg hover:text-primary transition-colors"
                    >
                      {label}
                    </Link>
                    <p className="mt-0.5 truncate text-xs text-muted-fg">
                      {assignment.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-fg tabular-nums">
                      {formatDateTime(submission.submitted_at)}
                      {submission.is_late ? ' · Late' : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <StatusBadge
                      kind="submission"
                      status={submission.status as SubmissionStatus}
                    />
                    {flagged > 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-warning">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        {flagged} flagged
                      </span>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
