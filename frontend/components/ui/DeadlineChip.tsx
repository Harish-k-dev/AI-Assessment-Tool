import { Clock } from 'lucide-react';
import { formatDateTime, timeLeft } from '@/format';
import { cn } from '@/lib/utils';

interface DeadlineChipProps {
  iso: string | null;
  className?: string;
}

export function DeadlineChip({ iso, className }: DeadlineChipProps) {
  if (!iso) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-border bg-bg px-3 py-1 text-[13px] font-medium text-muted-fg',
          className
        )}
      >
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>No deadline</span>
      </span>
    );
  }

  const { late, text, urgent } = timeLeft(iso);
  const label = late ? `Late by ${text}` : urgent ? `Due soon (${text})` : `Due in ${text}`;

  const tone = late
    ? 'bg-danger/10 text-danger border-danger/30'
    : urgent
      ? 'bg-accent text-accent-fg border-accent'
      : 'bg-bg text-fg border-border';

  return (
    <span
      title={formatDateTime(iso)}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-medium tabular-nums',
        tone,
        className
      )}
    >
      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
