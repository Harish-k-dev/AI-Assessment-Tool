import {
  assignmentStatus,
  submissionStatus,
  toneClass,
  type AssignmentStatus,
  type BadgeTone,
  type SubmissionStatus,
} from '@/status';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: AssignmentStatus | SubmissionStatus;
  kind?: 'assignment' | 'submission';
  className?: string;
}

const SHAPE_BY_TONE: Record<BadgeTone, string> = {
  success: 'rounded-full',
  warning: 'rounded-[2px] rotate-45',
  danger: 'rounded-[2px]',
  secondary: 'rounded-full',
  accent: 'rounded-full',
  neutral: 'rounded-full',
};

export function StatusBadge({ status, kind = 'assignment', className }: StatusBadgeProps) {
  const meta =
    kind === 'submission'
      ? submissionStatus[status as SubmissionStatus]
      : assignmentStatus[status as AssignmentStatus];

  const label = meta?.label ?? status;
  const toneKey: BadgeTone = meta?.tone ?? 'neutral';
  const tone = toneClass[toneKey];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 text-xs font-medium text-fg whitespace-nowrap',
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn('h-2 w-2 shrink-0', SHAPE_BY_TONE[toneKey], tone)}
      />
      <span>{label}</span>
    </span>
  );
}
