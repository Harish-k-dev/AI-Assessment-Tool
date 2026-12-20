'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQueries } from '@tanstack/react-query';
import { api } from '@/api';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatMarks } from '@/format';
import { useMe } from '@/lib/queries/auth';
import { useMySubjects } from '@/lib/queries/student';
import type { StudentAssignmentOut, SubjectOut } from '@/lib/types';

interface TaggedAssignment {
  assignment: StudentAssignmentOut;
  subject: SubjectOut;
}

function AssignmentTable({
  items,
  emptyTitle,
  emptyDescription,
  showMarksColumn,
}: {
  items: TaggedAssignment[];
  emptyTitle: string;
  emptyDescription: string;
  showMarksColumn?: boolean;
}) {
  if (items.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-bg text-xs font-semibold text-muted-fg">
            <th scope="col" className="px-4 py-3">Assignment</th>
            <th scope="col" className="px-4 py-3">Subject</th>
            <th scope="col" className="px-4 py-3">Deadline</th>
            <th scope="col" className="px-4 py-3">Status</th>
            {showMarksColumn ? (
              <th scope="col" className="px-4 py-3 text-right">Max</th>
            ) : null}
            <th scope="col" className="px-4 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map(({ assignment, subject }) => {
            const isReleased = assignment.status === 'MARKS_RELEASED';
            return (
              <tr key={assignment.id} className="hover:bg-bg/60 transition-colors">
                <td className="px-4 py-3.5 font-medium text-fg">
                  <Link
                    href={
                      isReleased
                        ? `/student/assignments/${assignment.id}/result`
                        : `/student/assignments/${assignment.id}`
                    }
                    className="hover:text-primary transition-colors"
                  >
                    {assignment.title}
                  </Link>
                  {assignment.is_group ? (
                    <span className="ml-2 text-xs font-normal text-muted-fg">Group</span>
                  ) : null}
                </td>
                <td className="px-4 py-3.5 text-muted-fg whitespace-nowrap">
                  {subject.code}
                </td>
                <td className="px-4 py-3.5">
                  <DeadlineChip iso={assignment.deadline} />
                </td>
                <td className="px-4 py-3.5">
                  <StatusBadge kind="assignment" status={assignment.status} />
                </td>
                {showMarksColumn ? (
                  <td className="px-4 py-3.5 text-right tabular-nums text-fg whitespace-nowrap">
                    {formatMarks(Number(assignment.max_marks))}
                  </td>
                ) : null}
                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  <Link
                    href={
                      isReleased
                        ? `/student/assignments/${assignment.id}/result`
                        : `/student/assignments/${assignment.id}`
                    }
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    {isReleased ? 'View result' : 'Open'}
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

function StudentDashboardContent() {
  const { data: me } = useMe();
  const searchParams = useSearchParams();
  const viewParam = searchParams.get('view');
  const view: 'all' | 'active' | 'completed' =
    viewParam === 'active' || viewParam === 'completed' ? viewParam : 'all';

  const {
    data: subjects = [],
    isLoading: subjectsLoading,
    isError: subjectsError,
    error: subjectsErrObj,
    refetch: refetchSubjects,
  } = useMySubjects();

  const assignmentQueries = useQueries({
    queries: subjects.map((subject) => ({
      queryKey: ['assignments', subject.id],
      queryFn: () => api.get<StudentAssignmentOut[]>(`/subjects/${subject.id}/assignments`),
      enabled: Boolean(subject.id),
    })),
  });

  const isLoading = subjectsLoading || assignmentQueries.some((q) => q.isLoading);
  const failedQuery = assignmentQueries.find((q) => q.isError);

  if (subjectsError) {
    return (
      <ErrorState
        message={subjectsErrObj instanceof Error ? subjectsErrObj.message : 'Unable to load subjects.'}
        onRetry={() => refetchSubjects()}
      />
    );
  }

  if (failedQuery) {
    return (
      <ErrorState
        message={failedQuery.error instanceof Error ? failedQuery.error.message : 'Unable to load assignments.'}
        onRetry={() => assignmentQueries.forEach((q) => q.refetch())}
      />
    );
  }

  const allItems: TaggedAssignment[] = subjects.flatMap((subject, idx) => {
    const list = assignmentQueries[idx]?.data ?? [];
    return list.map((assignment) => ({ assignment, subject }));
  });

  const nowMs = Date.now();
  const sevenDaysMs = 7 * 24 * 3_600_000;

  const dueSoon = allItems
    .filter(({ assignment }) => {
      if (assignment.status !== 'PUBLISHED' || !assignment.deadline) return false;
      const diff = new Date(assignment.deadline).getTime() - nowMs;
      return diff >= -24 * 3_600_000 && diff <= sevenDaysMs;
    })
    .sort(
      (a, b) =>
        new Date(a.assignment.deadline ?? 0).getTime() -
        new Date(b.assignment.deadline ?? 0).getTime()
    );

  const nextDue = dueSoon[0] ?? null;

  const activeAssignments = allItems
    .filter(({ assignment }) => assignment.status !== 'MARKS_RELEASED')
    .sort((a, b) => {
      if (!a.assignment.deadline && !b.assignment.deadline) return 0;
      if (!a.assignment.deadline) return 1;
      if (!b.assignment.deadline) return -1;
      return new Date(a.assignment.deadline).getTime() - new Date(b.assignment.deadline).getTime();
    });

  const completedAssignments = allItems.filter(
    ({ assignment }) => assignment.status === 'MARKS_RELEASED'
  );

  const attentionLine =
    dueSoon.length === 0
      ? 'No assignments due within 7 days.'
      : `${dueSoon.length} ${dueSoon.length === 1 ? 'assignment' : 'assignments'} due within 7 days.`;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-secondary sm:text-[28px]">
            {me?.name ? `Hello, ${me.name}` : 'Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-muted-fg tabular-nums">{attentionLine}</p>
        </div>
      </header>

      {isLoading ? (
        <CardSkeletonList count={4} />
      ) : (
        <>
          {view === 'all' && nextDue ? (
            <section
              aria-labelledby="next-due-heading"
              className="rounded-lg border border-border border-l-4 border-l-accent bg-surface px-6 py-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p id="next-due-heading" className="text-xs font-medium text-muted-fg">
                    Next due · {nextDue.subject.code}
                  </p>
                  <h2 className="font-heading text-lg font-semibold text-fg">
                    {nextDue.assignment.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <DeadlineChip iso={nextDue.assignment.deadline} />
                    <span className="text-xs text-muted-fg tabular-nums">
                      Max {formatMarks(Number(nextDue.assignment.max_marks))} marks
                    </span>
                  </div>
                </div>
                <Link
                  href={`/student/assignments/${nextDue.assignment.id}`}
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-fg transition-colors hover:bg-primary-hover"
                >
                  Open assignment
                </Link>
              </div>
            </section>
          ) : null}

          {(view === 'all' || view === 'active') && (
            <section
              id="active-assignments"
              aria-labelledby="active-assignments-heading"
              className="space-y-3 scroll-mt-24"
            >
              <div className="flex items-baseline justify-between gap-4">
                <h2
                  id="active-assignments-heading"
                  className="font-heading text-lg font-semibold text-secondary"
                >
                  Active assignments
                </h2>
                <span className="text-xs text-muted-fg tabular-nums">
                  {activeAssignments.length} total
                </span>
              </div>
              <AssignmentTable
                items={activeAssignments}
                showMarksColumn
                emptyTitle="No active assignments"
                emptyDescription="Published assignments for your enrolled subjects will appear here."
              />
            </section>
          )}

          {(view === 'all' || view === 'completed') && (
            <section
              id="completed-assignments"
              aria-labelledby="completed-heading"
              className="space-y-3 scroll-mt-24"
            >
              <div className="flex items-baseline justify-between gap-4">
                <h2
                  id="completed-heading"
                  className="font-heading text-lg font-semibold text-secondary"
                >
                  Completed assignments
                </h2>
                <span className="text-xs text-muted-fg tabular-nums">
                  {completedAssignments.length} released
                </span>
              </div>
              <AssignmentTable
                items={completedAssignments}
                showMarksColumn
                emptyTitle="No marks released yet"
                emptyDescription="Results appear here once faculty release marks for an assignment."
              />
            </section>
          )}

          {view === 'all' && (
            <section aria-labelledby="subjects-heading" className="space-y-3">
              <h2
                id="subjects-heading"
                className="font-heading text-lg font-semibold text-secondary"
              >
                Subjects
              </h2>
              {subjects.length === 0 ? (
                <EmptyState
                  title="No subjects enrolled"
                  description="Contact admin@tce.edu if your subject enrollments are missing."
                />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border bg-surface">
                  <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-bg text-xs font-semibold text-muted-fg">
                        <th scope="col" className="px-4 py-3">Code</th>
                        <th scope="col" className="px-4 py-3">Subject</th>
                        <th scope="col" className="px-4 py-3 text-right">Open</th>
                        <th scope="col" className="px-4 py-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {subjects.map((subject, idx) => {
                        const list = assignmentQueries[idx]?.data ?? [];
                        const openCount = list.filter((a) => a.status === 'PUBLISHED').length;
                        return (
                          <tr key={subject.id} className="hover:bg-bg/60 transition-colors">
                            <td className="px-4 py-3 font-medium text-secondary whitespace-nowrap">
                              {subject.code}
                            </td>
                            <td className="px-4 py-3 font-medium text-fg">
                              <Link
                                href={`/student/subjects/${subject.id}`}
                                className="hover:text-primary transition-colors"
                              >
                                {subject.name}
                              </Link>
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-fg">
                              {openCount}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-muted-fg">
                              {list.length}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<CardSkeletonList count={4} />}>
      <StudentDashboardContent />
    </Suspense>
  );
}
