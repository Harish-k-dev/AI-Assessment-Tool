'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatMarks, humanizeAssignmentType } from '@/format';
import {
  useDeleteAssignment,
  useFacultyAssignments,
  type FacultyAssignmentOut,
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
  const { data, isLoading, isError, error, refetch } = useFacultyAssignments();
  const deleteAssignment = useDeleteAssignment();

  useEffect(() => {
    setFilter(isValidFilter(statusParam) ? statusParam : 'ALL');
  }, [statusParam]);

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

  const all = data?.items ?? [];
  const items = all.filter((a) => {
    const matchesStatus = filter === 'ALL' || a.status === filter;
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || a.title.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-secondary sm:text-[28px]">
            Assignments
          </h1>
          <p className="mt-1 text-sm text-muted-fg tabular-nums">
            {items.length} {items.length === 1 ? 'assignment' : 'assignments'} shown
          </p>
        </div>
        <Link href="/faculty/assignments/new">
          <Button>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create assignment
          </Button>
        </Link>
      </header>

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
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search assignments"
          aria-label="Search assignments"
          className="h-9 w-full sm:w-56 rounded-md border border-border bg-surface px-3 text-sm text-fg"
        />
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No assignments match this filter"
          description="Try another status filter or create a new assignment."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-bg text-xs font-semibold text-muted-fg">
                <th scope="col" className="px-4 py-3">Assignment</th>
                <th scope="col" className="px-4 py-3">Type</th>
                <th scope="col" className="px-4 py-3">Deadline</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3 text-right">Max</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((asg) => (
                <tr key={asg.id} className="hover:bg-bg/60 transition-colors">
                  <td className="px-4 py-3.5 font-medium text-fg">
                    <Link
                      href={`/faculty/assignments/${asg.id}`}
                      className="hover:text-primary transition-colors"
                    >
                      {asg.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-fg whitespace-nowrap">
                    {humanizeAssignmentType(asg.type)}
                    {asg.is_group ? ' · Group' : ''}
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
                  <td className="px-4 py-3.5 text-right tabular-nums text-fg whitespace-nowrap">
                    {formatMarks(asg.max_marks)}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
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
              ))}
            </tbody>
          </table>
        </div>
      )}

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
