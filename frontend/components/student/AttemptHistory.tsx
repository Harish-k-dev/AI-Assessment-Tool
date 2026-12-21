import { Download } from 'lucide-react';
import { formatDateTime } from '@/format';
import type { SubmissionOut } from '@/lib/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1';

interface AttemptHistoryProps {
  attempts: SubmissionOut[];
}

export function AttemptHistory({ attempts }: AttemptHistoryProps) {
  return (
    <section
      aria-labelledby="attempts-heading"
      className="rounded-lg border border-border bg-surface p-6 space-y-4"
    >
      <h2 id="attempts-heading" className="font-heading text-base font-semibold text-secondary">
        Submission attempts
      </h2>

      {attempts.length === 0 ? (
        <p className="text-sm text-muted-fg">
          No submissions uploaded yet.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {attempts.map((attempt) => (
            <li
              key={attempt.id}
              className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="font-semibold text-fg tabular-nums">
                    Attempt {attempt.attempt_no}
                  </span>
                  {attempt.is_latest ? (
                    <span className="text-xs font-medium text-success">Counts for marks</span>
                  ) : null}
                  {attempt.is_late ? (
                    <span className="text-xs font-medium text-danger tabular-nums">
                      Late ({attempt.hours_late}h)
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-muted-fg tabular-nums">
                  Submitted {formatDateTime(attempt.submitted_at)}
                </p>
              </div>

              {attempt.file_path ? (
                <a
                  href={`${API_BASE}/submissions/${attempt.id}/file`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3.5 text-sm font-medium text-fg transition-colors hover:bg-bg w-full sm:w-auto"
                >
                  <Download className="h-4 w-4 text-muted-fg" aria-hidden="true" />
                  Download file
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
