import { CheckCircle2, Minus } from 'lucide-react';

interface ComparisonRow {
  dimension: string;
  manual: string;
  genericAi: string;
  platform: string;
}

const COMPARISON_ROWS: ComparisonRow[] = [
  {
    dimension: 'Rubric consistency',
    manual: 'Drifts across batches',
    genericAi: 'Prompt changes vary scores',
    platform: 'Same locked rubric per batch',
  },
  {
    dimension: 'Evidence for marks',
    manual: 'Slow to write manually',
    genericAi: 'May skip or invent quotes',
    platform: 'Quotes student text directly',
  },
  {
    dimension: 'Late-penalty maths',
    manual: 'Manual spreadsheet checks',
    genericAi: 'Unreliable model arithmetic',
    platform: 'Computed deterministically in code',
  },
  {
    dimension: 'Student privacy',
    manual: 'Manual sheet sharing',
    genericAi: 'No release gate',
    platform: 'Hidden until faculty release',
  },
];

export function ComparisonSection() {
  return (
    <section id="comparison" className="scroll-mt-20 border-b border-border bg-surface py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
        <h2 className="font-heading text-2xl font-semibold text-fg sm:text-3xl">
          How it compares
        </h2>

        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-bg">
                <th scope="col" className="px-5 py-3.5 font-heading font-semibold text-fg">
                  Criteria
                </th>
                <th scope="col" className="px-5 py-3.5 font-heading font-semibold text-muted-fg">
                  Manual grading
                </th>
                <th scope="col" className="px-5 py-3.5 font-heading font-semibold text-muted-fg">
                  Generic AI
                </th>
                <th scope="col" className="px-5 py-3.5 font-heading font-semibold text-primary">
                  TCE AI Assessment
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.dimension}>
                  <th scope="row" className="px-5 py-4 font-medium text-fg">
                    {row.dimension}
                  </th>
                  <td className="px-5 py-4 text-muted-fg">
                    <span className="inline-flex items-center gap-2">
                      <Minus className="h-4 w-4 shrink-0 text-muted-fg" aria-hidden="true" />
                      <span>{row.manual}</span>
                    </span>
                  </td>
                  <td className="px-5 py-4 text-muted-fg">
                    <span className="inline-flex items-center gap-2">
                      <Minus className="h-4 w-4 shrink-0 text-muted-fg" aria-hidden="true" />
                      <span>{row.genericAi}</span>
                    </span>
                  </td>
                  <td className="bg-primary/5 px-5 py-4 font-medium text-fg">
                    <span className="inline-flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{row.platform}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
