import { formatDateTime, timeLeft } from '@/format';
import { cn } from '@/lib/utils';

interface DeadlineChipProps {
  iso: string | null;
  className?: string;
}

export function DeadlineChip({ iso, className }: DeadlineChipProps) {
  if (!iso) {
    return (
      <span className={cn('text-xs text-muted-fg whitespace-nowrap', className)}>
        No deadline
      </span>
    );
  }

  const { late, text, urgent } = timeLeft(iso);
  const label = late ? `Late by ${text}` : urgent ? `Due in ${text}` : `Due in ${text}`;

  const tone = late
    ? 'font-semibold text-danger'
    : urgent
      ? 'font-semibold text-warning'
      : 'text-fg';

  return (
    <span
      title={formatDateTime(iso)}
      className={cn(
        'inline-flex items-center gap-1.5 text-xs tabular-nums whitespace-nowrap',
        tone,
        className
      )}
    >
      {late ? <span aria-hidden="true" className="h-1.5 w-1.5 bg-danger" /> : null}
      {!late && urgent ? (
        <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-warning" />
      ) : null}
      <span>{label}</span>
    </span>
  );
}
