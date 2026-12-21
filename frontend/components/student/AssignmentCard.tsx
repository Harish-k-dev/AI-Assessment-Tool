import Link from 'next/link';
import { formatMarks } from '@/format';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { AssignmentType, StudentAssignmentOut } from '@/lib/types';

const TYPE_LABEL: Record<AssignmentType, string> = {
  WRITTEN: 'Written',
  REPORT: 'Report',
  GFORM: 'Form',
};

interface AssignmentCardProps {
  assignment: StudentAssignmentOut;
  subjectLabel?: string;
  index?: number;
}

export function AssignmentCard({ assignment, subjectLabel }: AssignmentCardProps) {
  const isReleased = assignment.status === 'MARKS_RELEASED';
  const maxMarks = formatMarks(Number(assignment.max_marks));

  return (
    <article className="flex flex-col gap-4 rounded-lg border border-border bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-fg">
          {subjectLabel ? <span className="font-medium text-secondary">{subjectLabel}</span> : null}
          <span>{TYPE_LABEL[assignment.type]}</span>
          {assignment.is_group ? <span>Group</span> : null}
          <span className="tabular-nums">Max {maxMarks} marks</span>
        </div>

        <h3 className="font-heading text-base font-semibold text-fg break-words">
          {assignment.title}
        </h3>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <StatusBadge kind="assignment" status={assignment.status} />
          <DeadlineChip iso={assignment.deadline} />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isReleased ? (
          <Link
            href={`/student/assignments/${assignment.id}/result`}
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg transition-colors hover:bg-primary-hover"
          >
            View result
          </Link>
        ) : null}
        <Link
          href={`/student/assignments/${assignment.id}`}
          className={
            isReleased
              ? 'inline-flex h-9 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-fg transition-colors hover:bg-bg'
              : 'inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg transition-colors hover:bg-primary-hover'
          }
        >
          {isReleased ? 'Details' : 'Open'}
        </Link>
      </div>
    </article>
  );
}
