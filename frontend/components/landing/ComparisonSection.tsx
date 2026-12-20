import { CheckCircle2, Minus } from 'lucide-react';

interface ComparisonRow {
  dimension: string;
  manual: string;
  genericAi: string;
  platform: string;
}

const COMPARISON_ROWS: ComparisonRow[] = [
  {
    dimension: 'Rubric consistency across batches',
    manual: 'Varies over long grading sessions',
    genericAi: 'Ad-hoc prompts without criterion lock',
    platform: 'Versioned weighted rubrics enforced per submission',
  },
  {
    dimension: 'Quoted evidence & deduction reasons',
    manual: 'Time-intensive to write per student',
    genericAi: 'Often hallucinates or omits citations',
    platform: 'Extracts verbatim evidence; flags mismatches for review',
  },
  {
    dimension: 'Mark & late-penalty arithmetic',
    manual: 'Manual spreadsheet calculations',
    genericAi: 'Unreliable LLM arithmetic',
    platform: 'Totals, late days, caps, and cutoffs computed in code',
  },
  {
    dimension: 'Pre-release student privacy',
    manual: 'Manual file or sheet sharing',
    genericAi: 'No institutional release workflow',
    platform: 'API blocks all student marks until faculty release',
  },
  {
    dimension: 'Faculty override & score preservation',
    manual: 'Single mutable mark column',
    genericAi: 'No separation of draft and final',
    platform: 'Preserves AI marks; faculty edits save to final marks',
  },
  {
    dimension: 'Institutional access & audit trail',
    manual: 'Scattered email or local folders',
    genericAi: 'Public accounts, no audit log',
    platform: 'Restricted to @tce.edu & @student.tce.edu with audit history',
  },
];

export function ComparisonSection() {
  return (
    <section id="comparison" className="scroll-mt-20 border-b border-border bg-surface py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-3">
          <div className="h-1 w-14 rounded-full bg-primary" aria-hidden="true" />
          <h2 className="font-heading text-2xl font-semibold text-fg sm:text-3xl">
            How it compares
          </h2>
          <p className="text-base leading-relaxed text-muted-fg">
            Traditional manual grading is thorough but slow; general-purpose AI tools lack rubric
            structure, arithmetic reliability, and academic governance.
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-border bg-bg">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface">
                <th scope="col" className="px-5 py-4 font-heading text-sm font-semibold text-fg">
                  Evaluation dimension
                </th>
                <th scope="col" className="px-5 py-4 font-heading text-sm font-semibold text-muted-fg">
                  Manual grading
                </th>
                <th scope="col" className="px-5 py-4 font-heading text-sm font-semibold text-muted-fg">
                  Generic AI chatbots
                </th>
                <th
                  scope="col"
                  className="border-b-2 border-b-accent bg-primary px-5 py-4 font-heading text-sm font-semibold text-primary-fg"
                >
                  TCE AI Assessment Tool
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.dimension} className="bg-surface/60">
                  <th scope="row" className="px-5 py-4 font-medium text-fg align-top">
                    {row.dimension}
                  </th>
                  <td className="px-5 py-4 text-muted-fg align-top">
                    <span className="inline-flex items-start gap-2">
                      <Minus className="mt-0.5 h-4 w-4 shrink-0 text-muted-fg" aria-hidden="true" />
                      <span>{row.manual}</span>
                    </span>
                  </td>
                  <td className="px-5 py-4 text-muted-fg align-top">
                    <span className="inline-flex items-start gap-2">
                      <Minus className="mt-0.5 h-4 w-4 shrink-0 text-muted-fg" aria-hidden="true" />
                      <span>{row.genericAi}</span>
                    </span>
                  </td>
                  <td className="bg-accent/15 px-5 py-4 font-medium text-fg align-top">
                    <span className="inline-flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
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
      </div>
    </section>
  );
}
