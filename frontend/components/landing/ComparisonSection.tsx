import { Check, Minus, X } from 'lucide-react';

type Rating = 'partial' | 'weak';

interface ComparisonRow {
  dimension: string;
  manual: string;
  manualRating: Rating;
  genericAi: string;
  genericAiRating: Rating;
  platform: string;
}

const COMPARISON_ROWS: readonly ComparisonRow[] = [
  {
    dimension: 'Rubric consistency',
    manual: 'Drifts across batches',
    manualRating: 'partial',
    genericAi: 'Prompt changes vary scores',
    genericAiRating: 'weak',
    platform: 'Same locked rubric per batch',
  },
  {
    dimension: 'Evidence for marks',
    manual: 'Slow to write manually',
    manualRating: 'partial',
    genericAi: 'May skip or invent quotes',
    genericAiRating: 'weak',
    platform: 'Quotes student text directly',
  },
  {
    dimension: 'Late-penalty maths',
    manual: 'Manual spreadsheet checks',
    manualRating: 'partial',
    genericAi: 'Unreliable model arithmetic',
    genericAiRating: 'weak',
    platform: 'Computed deterministically in code',
  },
  {
    dimension: 'Student privacy',
    manual: 'Manual sheet sharing',
    manualRating: 'partial',
    genericAi: 'No release gate',
    genericAiRating: 'weak',
    platform: 'Hidden until faculty release',
  },
];

function CompetitorCell({ text, rating }: { text: string; rating: Rating }) {
  const Icon = rating === 'weak' ? X : Minus;
  const label = rating === 'weak' ? 'Weak' : 'Partial';
  return (
    <span className="inline-flex items-start gap-2">
      <Icon
        className="mt-0.5 h-4 w-4 shrink-0 text-muted-fg"
        aria-hidden="true"
      />
      <span>
        <span className="sr-only">{label}: </span>
        {text}
      </span>
    </span>
  );
}

export function ComparisonSection() {
  return (
    <section
      id="comparison"
      className="flex min-h-[calc(100svh-4rem)] scroll-mt-16 flex-col justify-center border-b border-border bg-surface py-16"
    >
      <div className="mx-auto w-full max-w-6xl space-y-10 px-4 sm:px-6 lg:px-8">
        <h2 className="font-heading text-2xl font-semibold text-secondary sm:text-3xl lg:text-4xl">
          How it compares
        </h2>

        {/* Desktop table */}
        <div className="hidden overflow-hidden rounded-lg border border-border bg-surface md:block">
          <table className="w-full border-collapse text-left text-sm lg:text-base">
            <thead>
              <tr className="border-b border-border bg-bg">
                <th
                  scope="col"
                  className="px-6 py-4 font-heading font-semibold text-fg lg:py-5"
                >
                  Criteria
                </th>
                <th
                  scope="col"
                  className="px-6 py-4 font-heading font-semibold text-muted-fg lg:py-5"
                >
                  Manual grading
                </th>
                <th
                  scope="col"
                  className="px-6 py-4 font-heading font-semibold text-muted-fg lg:py-5"
                >
                  Generic AI
                </th>
                <th
                  scope="col"
                  className="border-x border-primary/20 bg-primary px-6 py-4 font-heading font-semibold text-primary-fg lg:py-5"
                >
                  TCE AI Assessment
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.dimension}>
                  <th
                    scope="row"
                    className="px-6 py-5 font-medium text-fg lg:py-7"
                  >
                    {row.dimension}
                  </th>
                  <td className="px-6 py-5 text-muted-fg lg:py-7">
                    <CompetitorCell
                      text={row.manual}
                      rating={row.manualRating}
                    />
                  </td>
                  <td className="px-6 py-5 text-muted-fg lg:py-7">
                    <CompetitorCell
                      text={row.genericAi}
                      rating={row.genericAiRating}
                    />
                  </td>
                  <td className="border-x border-primary/20 bg-primary/5 px-6 py-5 font-medium text-fg lg:py-7">
                    <span className="inline-flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      <span>{row.platform}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile stacked cards */}
        <ul className="space-y-4 md:hidden">
          {COMPARISON_ROWS.map((row) => (
            <li
              key={row.dimension}
              className="overflow-hidden rounded-lg border border-border bg-surface"
            >
              <h3 className="border-b border-border bg-bg px-4 py-3 font-heading text-sm font-semibold text-fg">
                {row.dimension}
              </h3>
              <dl className="divide-y divide-border text-sm">
                <div className="space-y-1 px-4 py-3">
                  <dt className="text-xs font-medium text-muted-fg">Manual</dt>
                  <dd className="text-muted-fg">
                    <CompetitorCell
                      text={row.manual}
                      rating={row.manualRating}
                    />
                  </dd>
                </div>
                <div className="space-y-1 px-4 py-3">
                  <dt className="text-xs font-medium text-muted-fg">
                    Generic AI
                  </dt>
                  <dd className="text-muted-fg">
                    <CompetitorCell
                      text={row.genericAi}
                      rating={row.genericAiRating}
                    />
                  </dd>
                </div>
                <div className="space-y-1 border-t border-primary/20 bg-primary/5 px-4 py-3">
                  <dt className="text-xs font-semibold text-primary">
                    TCE AI Assessment
                  </dt>
                  <dd className="font-medium text-fg">
                    <span className="inline-flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      <span>{row.platform}</span>
                    </span>
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>

        <p className="text-sm text-muted-fg">
          TCE AI Assessment keeps faculty in control at every step.
        </p>
      </div>
    </section>
  );
}
