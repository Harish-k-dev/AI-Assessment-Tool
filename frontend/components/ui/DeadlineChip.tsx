import { Clock } from 'lucide-react';
import { formatDateTime, timeLeft } from '@/format';
import { cn } from '@/lib/utils';

interface DeadlineChipProps {
  iso: string;
  className?: string;
}

export function DeadlineChip({ iso, className }: DeadlineChipProps) {
  const { late, urgent } = timeLeft(iso);

  const tone = late
    ? 'bg-danger/10 text-danger border-danger/25'
    : urgent
      ? 'bg-warning/15 text-warning border-warning/30'
      : 'bg-bg text-muted-fg border-border';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium',
        tone,
        className
      )}
    >
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{formatDateTime(iso)}</span>
    </span>
  );
}
