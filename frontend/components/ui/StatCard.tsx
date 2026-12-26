import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type StatTone = 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'danger';

const ICON_TONE_CLASS: Record<StatTone, string> = {
  primary: 'bg-primary/10 text-primary',
  secondary: 'bg-secondary/10 text-secondary',
  accent: 'bg-accent/20 text-accent-fg',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-danger/10 text-danger',
};

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon: LucideIcon;
  tone?: StatTone;
  className?: string;
}

export function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  tone = 'secondary',
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors hover:border-secondary/30',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-muted-fg">{label}</p>
          <p className="font-heading text-2xl font-semibold tabular-nums text-secondary sm:text-[28px] leading-tight">
            {value}
          </p>
        </div>
        <div
          aria-hidden="true"
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
            ICON_TONE_CLASS[tone]
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {helper ? (
        <p className="mt-3 text-xs text-muted-fg tabular-nums truncate">{helper}</p>
      ) : null}
    </div>
  );
}
