import { User } from 'lucide-react';

const CONTRIBUTORS = [
  'Vishwajith G S',
  'Harish K',
  'Yaswanth V',
] as const;

export function DevelopedBySection() {
  return (
    <section id="developed-by" className="scroll-mt-20 bg-bg py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-2">
          <h2 className="font-heading text-2xl font-semibold text-fg sm:text-3xl">
            Built at TCE
          </h2>
          <p className="text-sm text-muted-fg">
            Department of Artificial Intelligence.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="font-heading text-sm font-semibold text-muted-fg">
            Developers
          </h3>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CONTRIBUTORS.map((name) => (
              <div
                key={name}
                className="flex items-center gap-4 rounded-xl border border-border bg-surface p-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <User className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="font-heading text-base font-semibold text-fg">
                  {name}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
