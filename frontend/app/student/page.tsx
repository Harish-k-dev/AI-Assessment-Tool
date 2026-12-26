'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQueries } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { api } from '@/api';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import {
  StudentAssignmentTable,
  StudentPerformancePanel,
  StudentQuickActions,
  StudentRecentSubmissions,
  StudentSubjectsPanel,
  type StudentSubmissionActivity,
  type TaggedStudentAssignment,
} from '@/components/student/StudentOverviewPanels';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { StatCard } from '@/components/ui/StatCard';
import { formatMarks } from '@/format';
import { useMe } from '@/lib/queries/auth';
import { useMySubjects } from '@/lib/queries/student';
import type {
  StudentAssignmentOut,
  StudentResultOut,
  SubmissionOut,
} from '@/lib/types';

function StudentDashboardContent() {
  const { data: me } = useMe();
  const searchParams = useSearchParams();
  const viewParam = searchParams.get('view');
  const view: 'all' | 'active' | 'completed' =
    viewParam === 'active' || viewParam === 'completed' ? viewParam : 'all';

  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    setNowMs(Date.now());
  }, []);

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

  const rawAssignments = subjects.flatMap((subject, idx) =>
    (assignmentQueries[idx]?.data ?? []).map((assignment) => ({ assignment, subject }))
  );

  const submissionQueries = useQueries({
    queries: rawAssignments.map(({ assignment }) => ({
      queryKey: ['my-submissions', assignment.id],
      queryFn: () => api.get<SubmissionOut[]>(`/assignments/${assignment.id}/my-submissions`),
      enabled: Boolean(assignment.id),
      retry: false,
    })),
  });

  const submissionsByAssignment = new Map<string, SubmissionOut[]>();
  rawAssignments.forEach(({ assignment }, idx) => {
    submissionsByAssignment.set(assignment.id, submissionQueries[idx]?.data ?? []);
  });

  const releasedWithSubmission = rawAssignments.filter(({ assignment }) => {
    if (assignment.status !== 'MARKS_RELEASED') return false;
    const attempts = submissionsByAssignment.get(assignment.id) ?? [];
    return attempts.length > 0;
  });

  const resultQueries = useQueries({
    queries: releasedWithSubmission.map(({ assignment }) => ({
      queryKey: ['result', assignment.id],
      queryFn: () => api.get<StudentResultOut>(`/me/assignments/${assignment.id}/result`),
      enabled: Boolean(assignment.id),
      retry: false,
    })),
  });

  const resultsByAssignment = new Map<string, StudentResultOut | null>();
  releasedWithSubmission.forEach(({ assignment }, idx) => {
    resultsByAssignment.set(assignment.id, resultQueries[idx]?.data ?? null);
  });

  const isLoading =
    subjectsLoading ||
    assignmentQueries.some((q) => q.isLoading);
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

  const allItems: TaggedStudentAssignment[] = rawAssignments.map(({ assignment, subject }) => {
    const attempts = submissionsByAssignment.get(assignment.id) ?? [];
    const latestSubmission =
      attempts.find((s) => s.is_latest) ??
      [...attempts].sort(
        (a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime()
      )[0] ??
      null;
    const result = resultsByAssignment.get(assignment.id) ?? null;
    return { assignment, subject, latestSubmission, result };
  });

  const itemsBySubject = new Map<string, TaggedStudentAssignment[]>();
  allItems.forEach((item) => {
    const list = itemsBySubject.get(item.subject.id) ?? [];
    list.push(item);
    itemsBySubject.set(item.subject.id, list);
  });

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

  const pendingAssignments = activeAssignments.filter(
    ({ assignment, latestSubmission }) =>
      assignment.status === 'PUBLISHED' && !latestSubmission
  );

  const submittedCount = allItems.filter(({ latestSubmission }) => Boolean(latestSubmission)).length;

  const sevenDaysMs = 7 * 24 * 3_600_000;
  const dueSoon =
    nowMs === null
      ? []
      : pendingAssignments.filter(({ assignment }) => {
          if (!assignment.deadline) return false;
          const diff = new Date(assignment.deadline).getTime() - nowMs;
          return diff >= -24 * 3_600_000 && diff <= sevenDaysMs;
        });
  const nextDue = dueSoon[0] ?? pendingAssignments[0] ?? null;

  const scoredItems = completedAssignments.filter((item) => item.result !== null);
  const averagePct =
    scoredItems.length > 0
      ? scoredItems.reduce((sum, item) => {
          const total = Number(item.result!.total);
          const max = Number(item.result!.max);
          return sum + (max > 0 ? (total / max) * 100 : 0);
        }, 0) / scoredItems.length
      : null;

  const recentSubmissions: StudentSubmissionActivity[] = rawAssignments
    .flatMap(({ assignment, subject }) =>
      (submissionsByAssignment.get(assignment.id) ?? []).map((submission) => ({
        submission,
        assignment,
        subject,
      }))
    )
    .sort(
      (a, b) =>
        new Date(b.submission.submitted_at).getTime() -
        new Date(a.submission.submitted_at).getTime()
    );

  const subtitleParts = [
    me?.department,
    me?.semester ? `Semester ${me.semester}` : null,
    me?.register_no,
  ].filter(Boolean);

  const contextMessage =
    dueSoon.length > 0
      ? `${dueSoon.length} ${dueSoon.length === 1 ? 'assignment' : 'assignments'} due within 7 days.`
      : pendingAssignments.length > 0
        ? `${pendingAssignments.length} pending ${pendingAssignments.length === 1 ? 'assignment' : 'assignments'} awaiting submission.`
        : 'You are all caught up on your current assignments.';

  return (
    <div className="space-y-6">
      <header className="rounded-xl border border-border bg-surface px-6 py-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-heading text-2xl font-semibold text-secondary sm:text-[28px]">
              {me?.name ? `Welcome back, ${me.name}` : 'Student dashboard'}
            </h1>
            <p className="text-sm text-muted-fg">{contextMessage}</p>
            {subtitleParts.length > 0 ? (
              <p className="text-xs text-muted-fg">{subtitleParts.join(' · ')}</p>
            ) : null}
          </div>
          {nextDue ? (
            <Link
              href={`/student/assignments/${nextDue.assignment.id}`}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-fg transition-colors hover:bg-primary-hover"
            >
              Open next due
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </header>

      {isLoading ? (
        <CardSkeletonList count={4} />
      ) : (
        <>
          <section
            aria-label="Overview statistics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <StatCard
              label="Total assignments"
              value={allItems.length}
              helper={`Across ${subjects.length} ${subjects.length === 1 ? 'subject' : 'subjects'}`}
              icon={BookOpen}
              tone="secondary"
            />
            <StatCard
              label="Pending"
              value={pendingAssignments.length}
              helper={
                dueSoon.length > 0
                  ? `${dueSoon.length} due within 7 days`
                  : 'No urgent deadlines'
              }
              icon={Clock}
              tone={dueSoon.length > 0 ? 'warning' : 'accent'}
            />
            <StatCard
              label="Submitted"
              value={submittedCount}
              helper={`${completedAssignments.length} with marks released`}
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              label="Average score"
              value={averagePct !== null ? `${averagePct.toFixed(1)}%` : '—'}
              helper={
                scoredItems.length > 0
                  ? `From ${scoredItems.length} released ${scoredItems.length === 1 ? 'result' : 'results'}`
                  : 'No marks released yet'
              }
              icon={Award}
              tone="primary"
            />
          </section>

          {view === 'all' && nextDue ? (
            <section
              aria-labelledby="next-due-heading"
              className="rounded-xl border border-border border-l-4 border-l-accent bg-surface px-6 py-4 shadow-sm"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p id="next-due-heading" className="text-xs font-medium text-muted-fg">
                    Next upcoming · {nextDue.subject.code}
                  </p>
                  <h2 className="font-heading text-base font-semibold text-fg">
                    {nextDue.assignment.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-4 pt-0.5">
                    <DeadlineChip iso={nextDue.assignment.deadline} />
                    <span className="text-xs text-muted-fg tabular-nums">
                      Max {formatMarks(nextDue.assignment.max_marks)} marks
                    </span>
                  </div>
                </div>
                <Link
                  href={`/student/assignments/${nextDue.assignment.id}`}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-4 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-fg"
                >
                  Open assignment
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>
          ) : null}

          <div
            className={
              view === 'all'
                ? 'grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'
                : 'space-y-6'
            }
          >
            <div className="min-w-0 space-y-6">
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
                      Recent and upcoming assignments
                    </h2>
                    <span className="text-xs text-muted-fg tabular-nums">
                      {activeAssignments.length} active
                    </span>
                  </div>
                  <StudentAssignmentTable
                    items={activeAssignments}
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
                  <StudentAssignmentTable
                    items={completedAssignments}
                    showScoreColumn
                    emptyTitle="No marks released yet"
                    emptyDescription="Results appear here once faculty release marks for an assignment."
                  />
                </section>
              )}

              {view === 'all' && (
                <StudentSubjectsPanel
                  subjects={subjects}
                  itemsBySubject={itemsBySubject}
                />
              )}
            </div>

            {view === 'all' && (
              <div className="min-w-0 space-y-6">
                <StudentQuickActions firstSubjectId={subjects[0]?.id} />
                <StudentPerformancePanel releasedItems={completedAssignments} />
                <StudentRecentSubmissions submissions={recentSubmissions} />
              </div>
            )}
          </div>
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
