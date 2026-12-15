import Link from 'next/link';
import { Clock } from 'lucide-react';

interface NotReleasedProps {
  assignmentId: string;
}

export function NotReleased({ assignmentId }: NotReleasedProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center shadow-sm">
      <div className="mb-4 rounded-full bg-bg p-4 text-secondary border border-border">
        <Clock className="h-7 w-7" aria-hidden="true" />
      </div>
      <h2 className="font-heading text-[22px] font-semibold text-secondary">
        Marks not released yet
      </h2>
      <p className="mt-2 max-w-md text-base text-muted-fg leading-relaxed">
        Marks will appear after your faculty releases them.
      </p>
      <Link
        href={`/student/assignments/${assignmentId}`}
        className="mt-6 inline-flex min-h-[44px] items-center rounded-lg border border-border bg-bg px-5 text-[15px] font-semibold text-fg hover:bg-surface transition-colors"
      >
        Return to assignment
      </Link>
    </div>
  );
}
