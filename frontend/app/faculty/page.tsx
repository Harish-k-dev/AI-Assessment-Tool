'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { ScrollReveal } from '@/components/animations/ScrollReveal';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { SpotlightCard } from '@/components/student/SpotlightCard';
import { Button } from '@/components/ui/Button';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFacultyAssignments } from '@/lib/queries/faculty';

const FILTERS = ['ALL', 'DRAFT', 'SAVED', 'PUBLISHED', 'EVALUATING', 'MARKS_RELEASED'] as const;

export default function FacultyDashboardPage() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('ALL');
  const { data, isLoading, isError, error, refetch } = useFacultyAssignments();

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
  const items = filter === 'ALL' ? all : all.filter((a) => a.status === filter);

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

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              filter === f
                ? 'border-primary bg-primary text-primary-fg'
                : 'border-border bg-surface text-muted-fg hover:text-fg'
            }`}
          >
            {f.replace('_', ' ')}
          </button>
        ))}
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
              <SpotlightCard className="p-5 flex flex-col justify-between gap-4 h-full">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-medium text-muted-fg">
                      {asg.type} • Max {asg.max_marks} marks
                    </span>
                    <StatusBadge status={asg.status} />
                  </div>
                  <h2 className="mt-1.5 font-heading text-base font-semibold text-fg">
                    {asg.title}
                  </h2>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-fg">
                    {asg.deadline && <DeadlineChip iso={asg.deadline} />}
                    <span>{asg.is_group ? 'Group' : 'Individual'}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                  <span className="text-muted-fg">Rubric v{asg.rubric_version}</span>
                  <Link
                    href={`/faculty/assignments/${asg.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    Open assignment →
                  </Link>
                </div>
              </SpotlightCard>
            </ScrollReveal>
          ))}
        </div>
      )}
    </div>
  );
}
