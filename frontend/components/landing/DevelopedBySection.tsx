import { BookOpen, Code2, Users } from 'lucide-react';

const CONTRIBUTORS = [
  {
    name: 'Vishwajith G S',
    focus: 'Backend architecture, state machines, AI evaluation pipeline & database design',
  },
  {
    name: 'Harish K',
    focus: 'Frontend portal, faculty & student workflows, design system & accessibility',
  },
] as const;

export function DevelopedBySection() {
  return (
    <section id="developed-by" className="scroll-mt-20 border-b border-border bg-bg py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-5">
            <div className="h-1 w-14 rounded-full bg-accent" aria-hidden="true" />
            <h2 className="font-heading text-2xl font-semibold text-fg sm:text-3xl">
              Developed by TCE AI
            </h2>
            <p className="text-base leading-relaxed text-muted-fg">
              Built at Thiagarajar College of Engineering as a dedicated academic evaluation
              workspace tailored to university rubrics, late-submission policies, and strict
              faculty-controlled mark publication.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {CONTRIBUTORS.map((person, idx) => (
              <div
                key={person.name}
                className="rounded-lg border border-border bg-surface p-5 space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${idx === 0 ? 'bg-primary/10 text-primary' : 'bg-accent/25 text-primary'
                      }`}
                  >
                    <Users className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="font-heading text-base font-semibold text-fg">
                    {person.name}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-muted-fg">{person.focus}</p>
              </div>
            ))}

            <div className="rounded-lg border border-border bg-surface p-5 space-y-2 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Code2 className="h-4 w-4 text-primary" aria-hidden="true" />
                  <h3 className="font-heading text-sm font-semibold text-fg">
                    Platform engineering stack
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-fg">
                  <BookOpen className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Department of Computer Science and Engineering
                </span>
              </div>
              <p className="text-sm text-muted-fg leading-relaxed">
                Next.js App Router, TypeScript, Tailwind CSS design tokens, FastAPI, SQLAlchemy 2,
                PostgreSQL, Celery, and Gemini rubric evaluation with deterministic backend
                validation.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
