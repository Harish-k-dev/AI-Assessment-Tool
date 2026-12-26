import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  FileCheck2,
  User,
} from 'lucide-react';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime, formatMarks, humanizeAssignmentType } from '@/format';
import type {
  StudentAssignmentOut,
  StudentResultOut,
  SubjectOut,
  SubmissionOut,
} from '@/lib/types';

export interface TaggedStudentAssignment {
  assignment: StudentAssignmentOut;
  subject: SubjectOut;
  latestSubmission: SubmissionOut | null;
  result: StudentResultOut | null;
}

export interface StudentSubmissionActivity {
  submission: SubmissionOut;
  assignment: StudentAssignmentOut;
  subject: SubjectOut;
}

function StudentSubmissionPill({ item }: { item: TaggedStudentAssignment }) {
  if (item.assignment.status === 'MARKS_RELEASED' && item.result) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Marks released
      </span>
    );
  }
  if (item.latestSubmission) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/10 px-2.5 py-0.5 text-xs font-medium text-secondary whitespace-nowrap">
        <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
        {item.latestSubmission.is_late ? 'Submitted late' : 'Submitted'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-medium text-warning whitespace-nowrap">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      Pending
    </span>
  );
}

export function StudentAssignmentTable({
  items,
  emptyTitle,
  emptyDescription,
  showScoreColumn,
}: {
  items: TaggedStudentAssignment[];
  emptyTitle: string;
  emptyDescription: string;
  showScoreColumn?: boolean;
}) {
  if (items.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-sm">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-bg/70 text-xs font-medium text-muted-fg">
            <th scope="col" className="px-4 py-3">Assignment</th>
            <th scope="col" className="px-4 py-3">Subject</th>
            <th scope="col" className="px-4 py-3">Due date</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="px-4 py-3 text-right">
              {showScoreColumn ? 'Score' : 'Max marks'}
            </th>
            <th scope="col" className="px-4 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => {
            const { assignment, subject, result, latestSubmission } = item;
            const isReleased = assignment.status === 'MARKS_RELEASED';
            const href = isReleased
              ? `/student/assignments/${assignment.id}/result`
              : `/student/assignments/${assignment.id}`;
            const actionLabel = isReleased
              ? 'View result'
              : latestSubmission
                ? 'View'
                : 'Open';

            return (
              <tr key={assignment.id} className="transition-colors hover:bg-bg/50">
                <td className="px-4 py-3.5">
                  <Link href={href} className="font-medium text-fg hover:text-primary transition-colors">
                    {assignment.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted-fg">
                    {humanizeAssignmentType(assignment.type)}
                    {assignment.is_group ? ' · Group' : ''}
                  </p>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <span className="font-medium text-secondary">{subject.code}</span>
                  <p className="text-xs text-muted-fg max-w-[160px] truncate">{subject.name}</p>
                </td>
                <td className="px-4 py-3.5">
                  <DeadlineChip iso={assignment.deadline} />
                </td>
                <td className="px-4 py-3.5">
                  {isReleased ? (
                    <StatusBadge kind="assignment" status={assignment.status} />
                  ) : (
                    <StudentSubmissionPill item={item} />
                  )}
                </td>
                <td className="px-4 py-3.5 text-right tabular-nums whitespace-nowrap">
                  {showScoreColumn ? (
                    result ? (
                      <span className="font-semibold text-fg">
                        {formatMarks(result.total)} / {formatMarks(result.max)}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-fg">—</span>
                    )
                  ) : (
                    <span className="text-fg">{formatMarks(assignment.max_marks)}</span>
                  )}
                </td>
                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  <Link
                    href={href}
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                  >
                    {actionLabel}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function StudentQuickActions({
  firstSubjectId,
}: {
  firstSubjectId?: string;
}) {
  const actions = [
    {
      label: 'View active assignments',
      href: '/student?view=active',
      icon: BookOpen,
      description: 'Open pending and upcoming coursework',
    },
    {
      label: 'View released results',
      href: '/student?view=completed',
      icon: FileCheck2,
      description: 'Check grades and feedback once released',
    },
    firstSubjectId
      ? {
          label: 'Browse enrolled subjects',
          href: `/student/subjects/${firstSubjectId}`,
          icon: BarChart3,
          description: 'See assignments grouped by subject',
        }
      : null,
    {
      label: 'Update my profile',
      href: '/student/profile',
      icon: User,
      description: 'Manage your student account details',
    },
  ].filter(Boolean) as {
    label: string;
    href: string;
    icon: typeof BookOpen;
    description: string;
  }[];

  return (
    <section
      aria-labelledby="student-quick-actions-heading"
      className="rounded-xl border border-border bg-surface p-5 shadow-sm"
    >
      <h2
        id="student-quick-actions-heading"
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

export function StudentPerformancePanel({
  releasedItems,
}: {
  releasedItems: TaggedStudentAssignment[];
}) {
  const scored = releasedItems.filter((item) => item.result !== null);

  return (
    <section
      aria-labelledby="student-performance-heading"
      className="rounded-xl border border-border bg-surface p-5 shadow-sm"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="student-performance-heading"
          className="font-heading text-base font-semibold text-secondary"
        >
          Performance overview
        </h2>
        <span className="text-xs text-muted-fg tabular-nums">{scored.length} released</span>
      </div>

      {scored.length === 0 ? (
        <p className="mt-3 text-sm text-muted-fg">
          Score summaries will appear here once faculty release your marks.
        </p>
      ) : (
        <ul className="mt-4 space-y-3.5">
          {scored.slice(0, 5).map(({ assignment, subject, result }) => {
            const total = Number(result!.total);
            const max = Number(result!.max);
            const pct = max > 0 ? Math.max(0, Math.min(100, (total / max) * 100)) : 0;
            return (
              <li key={assignment.id} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <Link
                    href={`/student/assignments/${assignment.id}/result`}
                    className="truncate font-medium text-fg hover:text-primary transition-colors"
                  >
                    {subject.code} · {assignment.title}
                  </Link>
                  <span className="shrink-0 font-semibold tabular-nums text-secondary">
                    {formatMarks(result!.total)} / {formatMarks(result!.max)}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`${assignment.title} score`}
                  aria-valuenow={Math.round(pct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2 w-full overflow-hidden rounded-full bg-bg"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function StudentRecentSubmissions({
  submissions,
}: {
  submissions: StudentSubmissionActivity[];
}) {
  return (
    <section
      aria-labelledby="student-recent-submissions-heading"
      className="rounded-xl border border-border bg-surface p-5 shadow-sm"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="student-recent-submissions-heading"
          className="font-heading text-base font-semibold text-secondary"
        >
          Recent submissions
        </h2>
        <span className="text-xs text-muted-fg tabular-nums">{submissions.length} total</span>
      </div>

      {submissions.length === 0 ? (
        <p className="mt-3 text-sm text-muted-fg">
          You have not submitted any assignments yet.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {submissions.slice(0, 5).map(({ submission, assignment, subject }) => {
            const isReleased = assignment.status === 'MARKS_RELEASED';
            return (
              <li key={submission.id} className="py-3 first:pt-1 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={
                        isReleased
                          ? `/student/assignments/${assignment.id}/result`
                          : `/student/assignments/${assignment.id}`
                      }
                      className="block truncate text-sm font-medium text-fg hover:text-primary transition-colors"
                    >
                      {assignment.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted-fg tabular-nums">
                      {subject.code} · Attempt {submission.attempt_no} ·{' '}
                      {formatDateTime(submission.submitted_at)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-bg px-2 py-0.5 text-xs font-medium text-fg border border-border whitespace-nowrap">
                    {isReleased
                      ? 'Released'
                      : submission.is_late
                        ? 'Late'
                        : 'Submitted'}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function StudentSubjectsPanel({
  subjects,
  itemsBySubject,
}: {
  subjects: SubjectOut[];
  itemsBySubject: Map<string, TaggedStudentAssignment[]>;
}) {
  return (
    <section aria-labelledby="subjects-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="subjects-heading"
          className="font-heading text-lg font-semibold text-secondary"
        >
          Enrolled subjects
        </h2>
        <span className="text-xs text-muted-fg tabular-nums">
          {subjects.length} {subjects.length === 1 ? 'subject' : 'subjects'}
        </span>
      </div>

      {subjects.length === 0 ? (
        <EmptyState
          title="No subjects enrolled"
          description="Contact admin@tce.edu if your subject enrollments are missing."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {subjects.map((subject) => {
            const list = itemsBySubject.get(subject.id) ?? [];
            const openCount = list.filter(
              (item) => item.assignment.status === 'PUBLISHED' && !item.latestSubmission
            ).length;
            return (
              <Link
                key={subject.id}
                href={`/student/subjects/${subject.id}`}
                className="group rounded-xl border border-border bg-surface p-4 shadow-sm transition-colors hover:border-primary/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-block rounded-md bg-secondary/10 px-2 py-0.5 text-xs font-medium text-secondary">
                      {subject.code}
                    </span>
                    <h3 className="mt-2 truncate font-heading text-sm font-semibold text-fg group-hover:text-primary transition-colors">
                      {subject.name}
                    </h3>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-muted-fg transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-3 flex items-center gap-4 text-xs text-muted-fg tabular-nums">
                  <span>{openCount} pending</span>
                  <span>{list.length} total</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
