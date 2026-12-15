import Link from 'next/link';
import { ArrowRight, Award, FileText, Users } from 'lucide-react';
import { formatMarks } from '@/format';
import { SpotlightCard } from '@/components/student/SpotlightCard';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { AssignmentType, StudentAssignmentOut } from '@/lib/types';

const TYPE_LABEL: Record<AssignmentType, string> = {
  WRITTEN: 'Written assignment',
  REPORT: 'Report',
  GFORM: 'Google Form',
};

interface AssignmentCardProps {
  assignment: StudentAssignmentOut;
  subjectLabel?: string;
  index?: number;
}

export function AssignmentCard({ assignment, subjectLabel, index = 0 }: AssignmentCardProps) {
  const isReleased = assignment.status === 'MARKS_RELEASED';
  const maxMarks = formatMarks(Number(assignment.max_marks));

  return (
    <SpotlightCard
      as="article"
      style={{ animationDelay: `${Math.min(index, 6) * 50}ms` }}
      className="animate-fade-up p-6 sm:p-7 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {subjectLabel ? (
            <span className="rounded-lg bg-bg px-3 py-1 text-[13px] font-semibold text-secondary border border-border">
              {subjectLabel}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-fg">
            <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            {TYPE_LABEL[assignment.type]}
          </span>
          {assignment.is_group ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg px-3 py-1 text-[13px] font-medium text-fg">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Group
            </span>
          ) : null}
          <StatusBadge kind="assignment" status={assignment.status} />
        </div>

        <h3 className="font-heading text-xl sm:text-[22px] font-semibold leading-snug text-secondary break-words">
          {assignment.title}
        </h3>

        <div className="flex flex-wrap items-center gap-3.5 text-sm sm:text-[15px] text-muted-fg">
          <DeadlineChip iso={assignment.deadline} />
          <span className="inline-flex items-center gap-1.5 tabular-nums font-medium text-fg">
            <Award className="h-4 w-4 text-primary" aria-hidden="true" />
            Max {maxMarks} marks
          </span>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-3">
        {isReleased ? (
          <Link
            href={`/student/assignments/${assignment.id}/result`}
            className="group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-secondary px-6 text-base font-semibold text-secondary-fg hover:opacity-90 active:scale-[0.985] transition-all w-full sm:w-auto"
          >
            View result
            <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        ) : null}
        <Link
          href={`/student/assignments/${assignment.id}`}
          className={
            isReleased
              ? 'inline-flex min-h-[48px] items-center justify-center rounded-xl border border-border bg-bg px-5 text-base font-medium text-fg hover:bg-surface active:scale-[0.985] transition-all w-full sm:w-auto'
              : 'group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-6 text-base font-semibold text-primary-fg shadow-sm hover:bg-primary-hover active:scale-[0.985] transition-all w-full sm:w-auto'
          }
        >
          {isReleased ? 'Details' : 'Open assignment'}
          {!isReleased ? (
            <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
          ) : null}
        </Link>
      </div>
    </SpotlightCard>
  );
}
