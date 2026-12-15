import {
  assignmentStatus,
  submissionStatus,
  toneClass,
  type AssignmentStatus,
  type SubmissionStatus,
} from '@/status';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: AssignmentStatus | SubmissionStatus;
  kind?: 'assignment' | 'submission';
  className?: string;
}

export function StatusBadge({ status, kind = 'assignment', className }: StatusBadgeProps) {
  const meta =
    kind === 'submission'
      ? submissionStatus[status as SubmissionStatus]
      : assignmentStatus[status as AssignmentStatus];

  const label = meta?.label ?? status;
  const tone = meta ? toneClass[meta.tone] : toneClass.neutral;

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-[13px] font-medium leading-none',
        tone,
        className
      )}
    >
      {label}
    </span>
  );
}
