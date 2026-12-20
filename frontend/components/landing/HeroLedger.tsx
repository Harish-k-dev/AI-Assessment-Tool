import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const INSTITUTIONAL_PILLARS = [
  'Faculty @tce.edu & Student @student.tce.edu access',
  'Faculty retain final authority on every score',
  'Marks hidden from students until explicit release',
  'Complete audit log on all edits and transitions',
] as const;

export function HeroLedger() {
  return (
    <section className="border-b border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-6">
            <h1 className="font-heading text-3xl font-semibold leading-[1.14] tracking-tight text-fg sm:text-5xl">
              Structured rubric evaluation with{' '}
              <span className="text-primary">faculty oversight</span>
            </h1>

            <p className="max-w-prose text-base leading-relaxed text-muted-fg sm:text-lg">
              Designed for Thiagarajar College of Engineering, the platform pairs weighted faculty
              rubrics and expected core ideas with evidence-backed AI draft scoring—ensuring faster
              grading turnaround while keeping every final mark under faculty control.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/login">
                <Button size="lg">
                  Sign in with TCE account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex h-12 items-center justify-center rounded-lg border border-primary/30 bg-accent/15 px-5 text-sm font-semibold text-fg transition-colors hover:bg-accent/25"
              >
                Explore how it works
              </a>
            </div>

            <dl className="grid max-w-xl grid-cols-1 gap-6 border-t border-border pt-7 sm:grid-cols-3">
              <div className="border-l-2 border-primary pl-3">
                <dt className="text-xs text-muted-fg">Formats</dt>
                <dd className="mt-1 font-heading text-base font-semibold text-fg">
                  Written, Report, Form
                </dd>
              </div>
              <div className="border-l-2 border-accent pl-3">
                <dt className="text-xs text-muted-fg">Penalty rule</dt>
                <dd className="mt-1 font-heading text-base font-semibold text-fg">
                  Deterministic in code
                </dd>
              </div>
              <div className="border-l-2 border-primary pl-3">
                <dt className="text-xs text-muted-fg">Release gate</dt>
                <dd className="mt-1 font-heading text-base font-semibold text-fg">
                  API enforced
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-6">
            <div className="mx-auto max-w-md lg:ml-auto lg:mr-0 rounded-xl border-2 border-primary/20 bg-bg p-3.5 shadow-sm">
              <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-border">
                <Image
                  src="/images/tce-campus.webp"
                  alt="Thiagarajar College of Engineering main campus building"
                  width={499}
                  height={499}
                  priority
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-accent/50 bg-surface px-4 py-3">
                <div>
                  <p className="font-heading text-sm font-semibold text-fg">
                    Thiagarajar College of Engineering
                  </p>
                  <p className="text-xs text-muted-fg">
                    Madurai • Where quality and ethics matter
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-fg tabular-nums">
                  Est. 1957
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-accent/50 bg-primary text-primary-fg">
        <div className="mx-auto grid max-w-7xl gap-3 px-4 py-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {INSTITUTIONAL_PILLARS.map((pillar) => (
            <div key={pillar} className="flex items-center gap-2 text-xs sm:text-[13px] font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>{pillar}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
