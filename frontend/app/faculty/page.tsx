'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueries } from '@tanstack/react-query';
import {
  ArrowRight,
  ClipboardCheck,
  FileText,
  Inbox,
  Plus,
  Rocket,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '@/api';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import {
  FacultyInsightsPanel,
  FacultyQuickActions,
  FacultyRecentActivity,
  type FacultyActivityItem,
} from '@/components/faculty/FacultyOverviewPanels';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatMarks, humanizeAssignmentType } from '@/format';
import { useMe } from '@/lib/queries/auth';
import {
  useDeleteAssignment,
  useFacultyAssignments,
  useFacultySubjects,
  type FacultyAssignmentOut,
  type FacultySubmissionListItem,
} from '@/lib/queries/faculty';

const FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'DRAFT', label: 'Draft' },
  { id: 'SAVED', label: 'Saved' },
  { id: 'PUBLISHED', label: 'Published' },
  { id: 'EVALUATING', label: 'Evaluating' },
  { id: 'MARKS_RELEASED', label: 'Marks released' },
] as const;

type FilterId = (typeof FILTERS)[number]['id'];

function isValidFilter(val: string | null): val is FilterId {
  return FILTERS.some((f) => f.id === val);
}

const PENDING_SUBMISSION_STATUSES = new Set([
  'SUBMITTED',
  'EVALUATING',
  'AI_EVALUATED',
  'NEEDS_MANUAL',
  'EVAL_FAILED',
]);

function FacultyDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const statusParam = searchParams.get('status');
  const [filter, setFilter] = useState<FilterId>(
    isValidFilter(statusParam) ? statusParam : 'ALL'
  );
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<FacultyAssignmentOut | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data: me } = useMe();
  const { data: subjects = [] } = useFacultySubjects();
  const { data, isLoading, isError, error, refetch } = useFacultyAssignments();
  const deleteAssignment = useDeleteAssignment();

  useEffect(() => {
    setFilter(isValidFilter(statusParam) ? statusParam : 'ALL');
  }, [statusParam]);

  const all = data?.items ?? [];
  const assignmentsWithSubmissions = all.filter(
    (a) => a.status !== 'DRAFT' && a.status !== 'SAVED'
  );

  const submissionQueries = useQueries({
    queries: assignmentsWithSubmissions.map((assignment) => ({
      queryKey: ['faculty', 'assignments', assignment.id, 'submissions'],
      queryFn: () =>
        api.get<FacultySubmissionListItem[]>(`/assignments/${assignment.id}/submissions`),
      enabled: Boolean(assignment.id),
      retry: false,
    })),
  });

  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const submissionsByAssignment = new Map<string, FacultySubmissionListItem[]>();
  assignmentsWithSubmissions.forEach((assignment, idx) => {
    submissionsByAssignment.set(assignment.id, submissionQueries[idx]?.data ?? []);
  });

  function handleFilterSelect(next: FilterId) {
    setFilter(next);
    router.replace(next === 'ALL' ? '/faculty' : `/faculty?status=${next}`);
  }

  if (isLoading) {
    return <CardSkeletonList count={4} />;
  }

  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Unable to load assignments.'}
        onRetry={() => refetch()}
      />
    );
  }

  const allSubmissions = Array.from(submissionsByAssignment.values()).flat();
  const totalSubmissions = allSubmissions.length;
  const pendingEvaluations = allSubmissions.filter((s) =>
    PENDING_SUBMISSION_STATUSES.has(s.status)
  ).length;
  const flaggedTotal = allSubmissions.reduce(
    (sum, s) => sum + (s.flagged_count ?? 0),
    0
  );
  const activeAssignmentsCount = all.filter(
    (a) => a.status === 'PUBLISHED' || a.status === 'CLOSED' || a.status === 'EVALUATING'
  ).length;
  const readyToReleaseCount = all.filter((a) => a.status === 'EVALUATED').length;
  const releasedCount = all.filter((a) => a.status === 'MARKS_RELEASED').length;

  const recentActivity: FacultyActivityItem[] = assignmentsWithSubmissions
    .flatMap((assignment) =>
      (submissionsByAssignment.get(assignment.id) ?? []).map((submission) => ({
        submission,
        assignment,
      }))
    )
    .sort(
      (a, b) =>
        new Date(b.submission.submitted_at).getTime() -
        new Date(a.submission.submitted_at).getTime()
    );

  const reviewCandidate =
    assignmentsWithSubmissions.find((a) => {
      const subs = submissionsByAssignment.get(a.id) ?? [];
      return subs.some((s) => PENDING_SUBMISSION_STATUSES.has(s.status));
    }) ??
    assignmentsWithSubmissions.find((a) => a.status === 'EVALUATED') ??
    assignmentsWithSubmissions[0];

  const items = all.filter((a) => {
    const matchesStatus = filter === 'ALL' || a.status === filter;
    const q = search.trim().toLowerCase();
    const subject = subjectById.get(a.subject_id);
    const matchesSearch =
      !q ||
      a.title.toLowerCase().includes(q) ||
      (subject?.code.toLowerCase().includes(q) ?? false) ||
      (subject?.name.toLowerCase().includes(q) ?? false);
    return matchesStatus && matchesSearch;
  });

  const subtitleParts = [me?.designation, me?.department].filter(Boolean);
  const contextLine =
    pendingEvaluations > 0
      ? `${pendingEvaluations} ${pendingEvaluations === 1 ? 'submission' : 'submissions'} awaiting evaluation or review.`
      : readyToReleaseCount > 0
        ? `${readyToReleaseCount} ${readyToReleaseCount === 1 ? 'assignment is' : 'assignments are'} ready for marks release.`
        : 'Manage assignments, rubrics, and student evaluations.';

  return (
    <div className="space-y-6">
      <header className="rounded-xl border border-border bg-surface px-6 py-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-heading text-2xl font-semibold text-secondary sm:text-[28px]">
              {me?.name ? `Welcome back, ${me.name}` : 'Faculty dashboard'}
            </h1>
            <p className="text-sm text-muted-fg">{contextLine}</p>
            {subtitleParts.length > 0 ? (
              <p className="text-xs text-muted-fg">{subtitleParts.join(' · ')}</p>
            ) : null}
          </div>
          <Link href="/faculty/assignments/new">
            <Button>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create assignment
            </Button>
          </Link>
        </div>
      </header>

      <section
        aria-label="Overview statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <StatCard
          label="Total assignments"
          value={all.length}
          helper={`${releasedCount} with marks released`}
          icon={FileText}
          tone="secondary"
        />
        <StatCard
          label="Active assignments"
          value={activeAssignmentsCount}
          helper={
            readyToReleaseCount > 0
              ? `${readyToReleaseCount} ready to release`
              : 'Published or evaluating'
          }
          icon={Rocket}
          tone="success"
        />
        <StatCard
          label="Submissions received"
          value={totalSubmissions}
          helper={`Across ${assignmentsWithSubmissions.length} live ${assignmentsWithSubmissions.length === 1 ? 'assignment' : 'assignments'}`}
          icon={Inbox}
          tone="primary"
        />
        <StatCard
          label="Pending evaluations"
          value={pendingEvaluations}
          helper={
            flaggedTotal > 0
              ? `${flaggedTotal} flagged ${flaggedTotal === 1 ? 'criterion' : 'criteria'}`
              : 'Needs evaluation or review'
          }
          icon={ClipboardCheck}
          tone={pendingEvaluations > 0 ? 'warning' : 'accent'}
        />
      </section>

      {reviewCandidate && (pendingEvaluations > 0 || readyToReleaseCount > 0) ? (
        <section
          aria-labelledby="faculty-callout-heading"
          className="rounded-xl border border-border border-l-4 border-l-accent bg-surface px-6 py-4 shadow-sm"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <p id="faculty-callout-heading" className="text-xs font-medium text-muted-fg">
                {reviewCandidate.status === 'EVALUATED'
                  ? 'Ready to release'
                  : 'Next to review'}
              </p>
              <h2 className="font-heading text-base font-semibold text-fg">
                {reviewCandidate.title}
              </h2>
            </div>
            <Link
              href={
                reviewCandidate.status === 'EVALUATED'
                  ? `/faculty/assignments/${reviewCandidate.id}/release`
                  : `/faculty/assignments/${reviewCandidate.id}/evaluation`
              }
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-4 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-fg"
            >
              {reviewCandidate.status === 'EVALUATED'
                ? 'Open release'
                : 'Review submissions'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-labelledby="faculty-assignments-heading" className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="faculty-assignments-heading"
              className="font-heading text-lg font-semibold text-secondary"
            >
              Assignment overview
            </h2>
            <span className="text-xs text-muted-fg tabular-nums">
              {items.length} {items.length === 1 ? 'assignment' : 'assignments'} shown
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleFilterSelect(f.id)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    filter === f.id
                      ? 'border-primary bg-primary text-primary-fg'
                      : 'border-border bg-surface text-muted-fg hover:text-fg'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-fg"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search assignments"
                aria-label="Search assignments"
                className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-fg placeholder:text-muted-fg"
              />
            </div>
          </div>

          {items.length === 0 ? (
            <EmptyState
              title="No assignments match this filter"
              description="Try another status filter or create a new assignment."
              action={
                <Link href="/faculty/assignments/new">
                  <Button size="sm">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Create assignment
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-sm">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-bg/70 text-xs font-medium text-muted-fg">
                    <th scope="col" className="px-4 py-3">Assignment</th>
                    <th scope="col" className="px-4 py-3">Deadline</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3 text-right">Submissions</th>
                    <th scope="col" className="px-4 py-3 text-right">Max</th>
                    <th scope="col" className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((asg) => {
                    const subject = subjectById.get(asg.subject_id);
                    const subs = submissionsByAssignment.get(asg.id);
                    const subCount = subs ? subs.length : null;
                    const pendingCount = subs
                      ? subs.filter((s) => PENDING_SUBMISSION_STATUSES.has(s.status)).length
                      : 0;

                    return (
                      <tr key={asg.id} className="transition-colors hover:bg-bg/50">
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/faculty/assignments/${asg.id}`}
                            className="font-medium text-fg hover:text-primary transition-colors"
                          >
                            {asg.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted-fg">
                            {subject ? `${subject.code} · ` : ''}
                            {humanizeAssignmentType(asg.type)}
                            {asg.is_group ? ' · Group' : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          {asg.deadline &&
                          asg.status !== 'EVALUATING' &&
                          asg.status !== 'MARKS_RELEASED' ? (
                            <DeadlineChip iso={asg.deadline} />
                          ) : (
                            <span className="text-xs text-muted-fg">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={asg.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums whitespace-nowrap">
                          {subCount === null ? (
                            <span className="text-xs text-muted-fg">—</span>
                          ) : (
                            <div>
                              <span className="font-medium text-fg">{subCount}</span>
                              {pendingCount > 0 ? (
                                <p className="text-xs text-warning">
                                  {pendingCount} pending
                                </p>
                              ) : null}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-fg whitespace-nowrap">
                          {formatMarks(asg.max_marks)}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {asg.status === 'EVALUATED' ? (
                              <Link
                                href={`/faculty/assignments/${asg.id}/release`}
                                className="text-sm font-medium text-success hover:underline"
                              >
                                Release
                              </Link>
                            ) : null}
                            <Link
                              href={`/faculty/assignments/${asg.id}/evaluation`}
                              className="text-sm font-medium text-primary hover:underline"
                            >
                              Submissions
                            </Link>
                            <button
                              type="button"
                              aria-label={`Delete ${asg.title}`}
                              onClick={() => {
                                setDeleteError(null);
                                setDeleteTarget(asg);
                              }}
                              className="rounded-md p-1.5 text-muted-fg transition-colors hover:bg-danger/10 hover:text-danger"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="min-w-0 space-y-6">
          <FacultyQuickActions reviewAssignmentId={reviewCandidate?.id} />
          <FacultyInsightsPanel assignments={all} submissions={allSubmissions} />
          <FacultyRecentActivity activity={recentActivity} />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title ?? 'assignment'}"?`}
        description="This permanently removes the assignment, its rubric criteria, and any student submissions or marks."
        confirmLabel="Delete assignment"
        pending={deleteAssignment.isPending}
        error={deleteError}
        onCancel={() => {
          if (!deleteAssignment.isPending) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleteError(null);
          try {
            await deleteAssignment.mutateAsync(deleteTarget.id);
            setDeleteTarget(null);
          } catch (err) {
            setDeleteError(
              err instanceof Error ? err.message : 'Unable to delete assignment.'
            );
          }
        }}
      />
    </div>
  );
}

export default function FacultyDashboardPage() {
  return (
    <Suspense fallback={<CardSkeletonList count={4} />}>
      <FacultyDashboardContent />
    </Suspense>
  );
}
