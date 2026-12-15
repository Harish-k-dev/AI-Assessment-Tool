'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowUpDown, ChevronRight } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { AssignmentCard } from '@/components/student/AssignmentCard';
import { SpotlightCard } from '@/components/student/SpotlightCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { useMySubjects, useSubjectAssignments } from '@/lib/queries/student';
import type { StudentAssignmentOut } from '@/lib/types';

type FilterTab = 'ALL' | 'OPEN' | 'IN_REVIEW' | 'RELEASED';
type SortOrder = 'ASC' | 'DESC';

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'OPEN', label: 'Open' },
  { key: 'IN_REVIEW', label: 'In review' },
  { key: 'RELEASED', label: 'Released' },
];

function matchesFilter(a: StudentAssignmentOut, tab: FilterTab): boolean {
  if (tab === 'ALL') return true;
  if (tab === 'OPEN') return a.status === 'PUBLISHED';
  if (tab === 'IN_REVIEW') {
    return a.status === 'CLOSED' || a.status === 'EVALUATING' || a.status === 'EVALUATED';
  }
  return a.status === 'MARKS_RELEASED';
}

export default function StudentSubjectPage() {
  const params = useParams<{ id: string }>();
  const subjectId = params?.id ?? '';
  const [tab, setTab] = useState<FilterTab>('ALL');
  const [sortOrder, setSortOrder] = useState<SortOrder>('ASC');

  const { data: subjects = [] } = useMySubjects();
  const subject = subjects.find((s) => s.id === subjectId);

  const {
    data: assignments = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useSubjectAssignments(subjectId);

  const filtered = assignments
    .filter((a) => matchesFilter(a, tab))
    .sort((a, b) => {
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      const diff = new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      return sortOrder === 'ASC' ? diff : -diff;
    });

  return (
    <div className="space-y-7">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[15px] text-muted-fg">
        <Link href="/student" className="font-medium text-primary hover:underline">
          Dashboard
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="font-medium text-fg truncate">
          {subject ? `${subject.code} — ${subject.name}` : 'Subject'}
        </span>
      </nav>

      {/* Header */}
      <SpotlightCard interactive={false} className="rounded-3xl p-7 sm:p-9">
        <div className="flex flex-wrap items-center gap-3">
          {subject ? (
            <span className="rounded-lg bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
              {subject.code}
            </span>
          ) : null}
          {subject?.department ? (
            <span className="text-[15px] font-medium text-muted-fg">{subject.department}</span>
          ) : null}
        </div>
        <h1 className="mt-3 font-heading text-[clamp(1.75rem,2.6vw,2.375rem)] font-semibold leading-tight text-secondary break-words">
          {subject ? subject.name : 'Subject assignments'}
        </h1>
        <p className="mt-2.5 text-base sm:text-[17px] text-muted-fg max-w-2xl leading-relaxed">
          View published assignments, deadlines, submission statuses, and officially released results.
        </p>
      </SpotlightCard>

      {/* Filters & Sorting */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter assignments">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`min-h-[44px] rounded-full border px-5 text-[15px] font-medium transition-all duration-150 ${
                tab === t.key
                  ? 'border-primary bg-primary text-primary-fg shadow-sm'
                  : 'border-border bg-surface text-muted-fg hover:text-fg hover:border-primary/40'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'))}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-[15px] font-medium text-fg hover:bg-bg active:scale-[0.99] transition-all self-start sm:self-auto"
        >
          <ArrowUpDown className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Deadline: {sortOrder === 'ASC' ? 'Earliest first' : 'Latest first'}</span>
        </button>
      </div>

      {isLoading ? (
        <CardSkeletonList count={3} />
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Unable to load subject assignments.'}
          onRetry={() => refetch()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No assignments found"
          description="Try another filter or check back after your faculty publishes new work."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((assignment, idx) => (
            <AssignmentCard key={assignment.id} assignment={assignment} index={idx} />
          ))}
        </div>
      )}
    </div>
  );
}
