'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { DEMO_ASSIGNMENTS } from '@/lib/mock-data';

const FILTERS = ['ALL', 'DRAFT', 'PUBLISHED', 'EVALUATING', 'MARKS_RELEASED'] as const;

export default function FacultyDashboardPage() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('ALL');

  const items =
    filter === 'ALL'
      ? DEMO_ASSIGNMENTS
      : DEMO_ASSIGNMENTS.filter((a) => a.status === filter);

  return (
    <AppShell role="faculty">
      <PageHeader
        title="Assignments"
        description="Manage rubrics, monitor evaluation progress, and release marks."
        action={
          <Link href="/faculty/assignments/new">
            <Button>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Assignment
            </Button>
          </Link>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors ${
              filter === f
                ? 'border-primary bg-primary text-primary-fg'
                : 'border-border bg-surface text-muted-fg hover:text-fg'
            }`}
          >
            {f}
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
          {items.map((asg) => (
            <div
              key={asg.id}
              className="rounded-lg border border-border bg-surface p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs font-medium text-muted-fg">
                    {asg.subjectCode} • {asg.subjectName}
                  </span>
                  <StatusBadge status={asg.status} />
                </div>
                <h2 className="mt-1.5 font-heading text-base font-semibold text-fg">
                  {asg.title}
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-fg">
                  <DeadlineChip iso={asg.dueAt} />
                  <span>Max {asg.maxMarks} marks</span>
                  <span>
                    {asg.submittedCount}/{asg.totalStudents} submitted
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                <span className="text-muted-fg">
                  Reviewed: {asg.reviewedCount}/{asg.submittedCount}
                </span>
                <span className="font-medium text-primary">Open →</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
