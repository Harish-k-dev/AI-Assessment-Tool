import { formatMarks } from '@/format';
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
    <div className="space-y-6">
      {/* Marked sheet */}
      <article className="overflow-hidden rounded-lg border border-border bg-surface">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border px-6 py-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-fg">Released result</p>
            <h2 className="font-heading text-lg font-semibold text-secondary">
              Evaluation breakdown
            </h2>
          </div>

          <div className="flex items-baseline gap-3">
            {showAiLabel ? (
              <span className="text-xs font-medium text-muted-fg">AI-assisted</span>
            ) : null}
            <div className="border border-primary/30 bg-bg px-4 py-1.5 rounded-md text-right">
              <span className="font-heading text-2xl font-semibold text-primary tabular-nums">
                {total}
              </span>
              <span className="ml-1 text-sm font-medium text-muted-fg tabular-nums">
                / {max}
              </span>
            </div>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-bg text-xs font-semibold text-muted-fg">
                <th scope="col" className="px-6 py-3">Criterion</th>
                <th scope="col" className="px-6 py-3 text-right whitespace-nowrap">Marks</th>
                <th scope="col" className="px-6 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {result.criteria.map((c) => (
                <tr key={c.name}>
                  <th scope="row" className="px-6 py-4 font-medium text-fg align-top">
                    <span>{c.name}</span>
                    {c.ai_assisted === true ? (
                      <span className="ml-2 text-xs font-normal text-muted-fg">
                        (AI-assisted)
                      </span>
                    ) : null}
                  </th>
                  <td className="px-6 py-4 text-right font-semibold text-secondary tabular-nums whitespace-nowrap align-top">
                    {formatMarks(Number(c.awarded))}
                    <span className="font-normal text-muted-fg">
                      {' '}
                      / {formatMarks(Number(c.max))}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-muted-fg leading-relaxed max-w-prose">
                    {c.reason}
                  </td>
                </tr>
              ))}

              <tr className="bg-bg/50">
                <th scope="row" className="px-6 py-3.5 font-medium text-fg">
                  Late penalty
                </th>
                <td className="px-6 py-3.5 text-right font-medium text-fg tabular-nums whitespace-nowrap">
                  {penaltyPct > 0 ? `-${formatMarks(penaltyPct)}%` : '0%'}
                </td>
                <td className="px-6 py-3.5 text-muted-fg">{result.late_penalty.reason}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-secondary bg-bg">
                <th scope="row" className="px-6 py-4 font-heading text-base font-semibold text-secondary">
                  Final mark
                </th>
                <td className="px-6 py-4 text-right font-heading text-lg font-semibold text-primary tabular-nums whitespace-nowrap">
                  {total}
                  <span className="text-sm font-normal text-muted-fg"> / {max}</span>
                </td>
                <td className="px-6 py-4 text-xs text-muted-fg">Official released score</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </article>

      {/* Margin-style remarks */}
      {result.remarks ? (
        <aside className="border-l-2 border-l-primary pl-5 py-1 space-y-1">
          <h3 className="font-heading text-sm font-semibold text-secondary">
            Faculty remarks
          </h3>
          <p className="whitespace-pre-line text-sm leading-relaxed text-fg max-w-prose">
            {result.remarks}
          </p>
        </aside>
      ) : null}
    </div>
  );
}
