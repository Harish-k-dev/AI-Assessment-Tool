const FEATURE_LIST = [
  {
    title: 'Weighted rubrics',
    description: 'Set marks per criterion.',
  },
  {
    title: 'PDF, DOCX, forms',
    description: 'Scanned files fall back to OCR.',
  },
  {
    title: 'Evidence-backed scores',
    description: "Every mark cites the student's text.",
  },
  {
    title: 'Penalties in code',
    description: 'Late days and caps are calculated, not guessed.',
  },
  {
    title: 'Release gate',
    description: 'Students see nothing until you release.',
  },
  {
    title: 'Full audit trail',
    description: 'Every edit is logged.',
  },
] as const;

export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-20 border-b border-border bg-bg py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
        <h2 className="font-heading text-2xl font-semibold text-secondary sm:text-3xl">
          Built for academic grading
        </h2>

        <dl className="grid gap-x-10 border-t border-border sm:grid-cols-2 lg:grid-cols-3">
          {FEATURE_LIST.map((feature) => (
            <div
              key={feature.title}
              className="border-b border-border py-6 space-y-1.5"
            >
              <dt className="font-heading text-base font-semibold text-fg">
                {feature.title}
              </dt>
              <dd className="text-sm text-muted-fg">{feature.description}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
