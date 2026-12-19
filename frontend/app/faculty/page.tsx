'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { ScrollReveal } from '@/components/animations/ScrollReveal';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { SpotlightCard } from '@/components/student/SpotlightCard';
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-fg">Assignments</h1>
          <p className="mt-1 text-sm text-muted-fg">
            Manage rubrics, monitor evaluation progress, and release marks.
          </p>
        </div>
        <Link href="/faculty/assignments/new">
          <Button>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create assignment
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => handleFilterSelect(f.id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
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
          placeholder="Search assignments..."
          aria-label="Search assignments"
          className="h-9 w-full sm:w-56 rounded-md border border-border bg-surface px-3 text-sm text-fg"
        />
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No assignments match this filter"
          description="Try selecting another status filter or create a new assignment."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((asg, idx) => (
            <ScrollReveal key={asg.id} delayMs={idx * 40}>
              <SpotlightCard className="p-5 flex flex-col justify-between gap-4 h-full hover:border-primary/50 transition-colors">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-medium text-muted-fg">
                      {humanizeAssignmentType(asg.type)} • Max {formatMarks(asg.max_marks)} marks
                    </span>
                    <StatusBadge status={asg.status} />
                  </div>
                  <Link href={`/faculty/assignments/${asg.id}`} className="block mt-1.5 group">
                    <h2 className="font-heading text-base font-semibold text-fg group-hover:text-primary transition-colors">
                      {asg.title}
                    </h2>
                  </Link>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-fg">
                    {asg.deadline &&
                      asg.status !== 'EVALUATING' &&
                      asg.status !== 'MARKS_RELEASED' && <DeadlineChip iso={asg.deadline} />}
                    <span>{asg.is_group ? 'Group' : 'Individual'}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/faculty/assignments/${asg.id}/evaluation`}>
                      <Button type="button" variant="outline" size="sm">
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        View submissions
                      </Button>
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(asg);
                      }}
                      className="border-danger/30 text-danger hover:bg-danger/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  </div>
                  <Link
                    href={`/faculty/assignments/${asg.id}`}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Open details →
                  </Link>
                </div>
              </SpotlightCard>
            </ScrollReveal>
          ))}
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
