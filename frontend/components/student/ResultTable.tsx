import { Award, MessageSquareText } from 'lucide-react';
import { formatMarks } from '@/format';
import { SpotlightCard } from '@/components/student/SpotlightCard';
import type { StudentResultOut } from '@/lib/types';

interface ResultTableProps {
  result: StudentResultOut;
}

export function ResultTable({ result }: ResultTableProps) {
  const total = formatMarks(Number(result.total));
  const max = formatMarks(Number(result.max));
  const penaltyPct = Number(result.late_penalty.percent);
  const showAiLabel = result.criteria.some((c) => c.ai_assisted === true);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Total Summary */}
      <SpotlightCard interactive={false} className="p-7 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-success/15 text-success">
            <Award className="h-7 w-7" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-fg">Released final score</p>
            <p className="mt-0.5 font-heading text-[32px] sm:text-[38px] font-semibold text-secondary tabular-nums leading-tight">
              {total} / {max}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-success px-4 py-1.5 text-sm font-semibold text-success-fg">
            Marks released
          </span>
          {showAiLabel ? (
            <span className="rounded-full border border-border bg-bg px-3.5 py-1.5 text-[13px] font-medium text-muted-fg">
              AI-assisted evaluation
            </span>
          ) : null}
        </div>
      </SpotlightCard>

      {/* Criteria Breakdown */}
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
        <table className="w-full text-left text-base">
          <thead className="border-b border-border bg-bg text-sm font-semibold text-muted-fg">
            <tr>
              <th scope="col" className="px-5 py-3.5">Criterion</th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap">Marks</th>
              <th scope="col" className="px-5 py-3.5">Feedback</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {result.criteria.map((c) => (
              <tr key={c.name}>
                <td className="px-5 py-4 font-medium text-fg align-top">
                  <span>{c.name}</span>
                  {c.ai_assisted === true ? (
                    <span className="ml-2 inline-block rounded-full bg-bg px-2.5 py-0.5 text-xs font-normal text-muted-fg border border-border">
                      AI-assisted
                    </span>
                  ) : null}
                </td>
                <td className="px-5 py-4 font-semibold text-secondary tabular-nums whitespace-nowrap align-top">
                  {formatMarks(Number(c.awarded))} / {formatMarks(Number(c.max))}
                </td>
                <td className="px-5 py-4 text-sm sm:text-base text-muted-fg leading-relaxed max-w-prose">
                  {c.reason}
                </td>
              </tr>
            ))}

            <tr className="bg-bg/60">
              <td className="px-5 py-4 font-medium text-fg">Late penalty</td>
              <td className="px-5 py-4 font-semibold text-fg tabular-nums whitespace-nowrap">
                {penaltyPct > 0 ? `-${formatMarks(penaltyPct)}%` : '0%'}
              </td>
              <td className="px-5 py-4 text-sm sm:text-base text-muted-fg">
                {result.late_penalty.reason}
              </td>
            </tr>

            <tr className="bg-bg font-semibold">
              <td className="px-5 py-4 text-secondary">Total</td>
              <td className="px-5 py-4 text-secondary tabular-nums whitespace-nowrap">
                {total} / {max}
              </td>
              <td className="px-5 py-4 text-sm text-muted-fg font-normal">Final released mark</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Remarks */}
      {result.remarks ? (
        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-sm space-y-2">
          <h2 className="font-heading text-lg font-semibold text-secondary flex items-center gap-2">
            <MessageSquareText className="h-5 w-5 text-primary" aria-hidden="true" />
            Faculty remarks
          </h2>
          <p className="whitespace-pre-line text-base leading-relaxed text-fg max-w-prose">
            {result.remarks}
          </p>
        </div>
      ) : null}
    </div>
  );
}
