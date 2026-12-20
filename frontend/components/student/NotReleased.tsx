import Link from 'next/link';

interface NotReleasedProps {
  assignmentId: string;
}

export function NotReleased({ assignmentId }: NotReleasedProps) {
  return (
    <div className="rounded-lg border border-border bg-surface p-8 space-y-3">
      <h2 className="font-heading text-lg font-semibold text-secondary">
        Marks not released yet
      </h2>
      <p className="max-w-md text-sm text-muted-fg">
        Your result will appear here once faculty release marks for this assignment.
      </p>
      <div className="pt-2">
        <Link
          href={`/student/assignments/${assignmentId}`}
          className="inline-flex h-9 items-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-fg transition-colors hover:bg-bg"
        >
          Return to assignment
        </Link>
      </div>
    </div>
  );
}
