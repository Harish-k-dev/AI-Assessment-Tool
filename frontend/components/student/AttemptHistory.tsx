import { Download, FileText, History } from 'lucide-react';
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
      className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-sm space-y-4"
    >
      <div className="flex items-center gap-2.5">
        <History className="h-5 w-5 text-primary" aria-hidden="true" />
        <h2 id="attempts-heading" className="font-heading text-[20px] sm:text-[22px] font-semibold text-secondary">
          Submission attempts
        </h2>
      </div>

      {attempts.length === 0 ? (
        <p className="text-sm sm:text-base text-muted-fg">
          No submissions uploaded yet. Your attempt history will appear here after your first upload.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {attempts.map((attempt) => (
            <li
              key={attempt.id}
              className="flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 text-base font-semibold text-fg tabular-nums">
                    <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
                    Attempt #{attempt.attempt_no}
                  </span>
                  {attempt.is_latest ? (
                    <span className="rounded-full bg-success px-3 py-1 text-[13px] font-medium text-success-fg leading-none">
                      Counts for marks
                    </span>
                  ) : null}
                  {attempt.is_late ? (
                    <span className="rounded-full bg-danger px-3 py-1 text-[13px] font-medium text-danger-fg leading-none tabular-nums">
                      Late ({attempt.hours_late}h)
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-muted-fg tabular-nums">
                  Submitted {formatDateTime(attempt.submitted_at)}
                </p>
              </div>

              {attempt.file_path ? (
                <a
                  href={`${API_BASE}/submissions/${attempt.id}/file`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-border bg-bg px-4 text-sm font-medium text-fg hover:bg-surface transition-colors w-full sm:w-auto"
                >
                  <Download className="h-4 w-4 text-primary" aria-hidden="true" />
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
