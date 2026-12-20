import {
  Calculator,
  FileText,
  History,
  ListChecks,
  Lock,
} from 'lucide-react';

const SECONDARY_FEATURES = [
  {
    title: 'Weighted rubrics',
    description: 'Set marks per criterion.',
    icon: ListChecks,
  },
  {
    title: 'PDF, DOCX, forms',
    description: 'Scanned files fall back to OCR.',
    icon: FileText,
  },
  {
    title: 'Penalties in code',
    description: 'Late days and caps are calculated, not guessed.',
    icon: Calculator,
  },
  {
    title: 'Full audit trail',
    description: 'Every edit is logged.',
    icon: History,
  },
] as const;

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="flex min-h-[calc(100svh-4rem)] scroll-mt-16 flex-col justify-center border-b border-border bg-bg py-16"
    >
      <div className="mx-auto w-full max-w-6xl space-y-10 px-4 sm:px-6 lg:px-8">
        <h2 className="font-heading text-2xl font-semibold text-secondary sm:text-3xl lg:text-4xl">
          Built for academic grading
        </h2>

        <div className="space-y-5 lg:space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
            <article className="flex flex-col justify-between gap-7 rounded-lg border border-border bg-surface p-6 lg:p-8">
              <div className="space-y-1.5">
                <h3 className="font-heading text-lg font-semibold text-fg">
                  Evidence-backed scores
                </h3>
                <p className="text-sm text-muted-fg">
                  Every mark cites the student&apos;s text.
                </p>
              </div>

              <div
                aria-hidden="true"
                className="space-y-3 rounded-md border border-border bg-bg p-5"
              >
                <p className="text-sm leading-relaxed text-fg">
                  &ldquo;Merge sort keeps{' '}
                  <mark className="rounded bg-accent/25 px-1 py-0.5 text-fg">
                    O(n log n) time in all cases
                  </mark>{' '}
                  by splitting the input in half.&rdquo;
                </p>
                <div>
                  <span className="inline-flex items-center rounded border border-border bg-surface px-2 py-0.5 text-xs font-medium tabular-nums text-fg">
                    Marks: 8 / 10
                  </span>
                </div>
              </div>
            </article>

            <article className="flex flex-col justify-between gap-7 rounded-lg border border-border bg-surface p-6 lg:p-8">
              <div className="space-y-1.5">
                <h3 className="font-heading text-lg font-semibold text-fg">
                  Release gate
                </h3>
                <p className="text-sm text-muted-fg">
                  Students see nothing until you release.
                </p>
              </div>

              <div
                aria-hidden="true"
                className="divide-y divide-border overflow-hidden rounded-md border border-border bg-bg"
              >
                <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="text-muted-fg">Faculty view</span>
                  <span className="font-medium text-success">Visible</span>
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="text-muted-fg">Student view</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                    <Lock
                      className="h-5 w-5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    Locked
                  </span>
                </div>
              </div>
            </article>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {SECONDARY_FEATURES.map(({ title, description, icon: Icon }) => (
              <article
                key={title}
                className="space-y-4 rounded-lg border border-border bg-surface p-6"
              >
                <Icon
                  className="h-5 w-5 text-primary"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h3 className="font-heading text-base font-semibold text-fg">
                    {title}
                  </h3>
                  <p className="text-sm text-muted-fg">{description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
