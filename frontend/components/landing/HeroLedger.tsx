import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const HERO_CHIPS = [
  'Faculty final say',
  'Marks hidden until release',
  'Full audit log',
] as const;

export function HeroLedger() {
  return (
    <section className="flex min-h-[calc(100svh-4rem)] flex-col justify-center border-b border-border bg-surface py-12 lg:py-16">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-14">
          <div className="animate-fade-up space-y-7 lg:col-span-7">
            <h1 className="font-heading text-4xl font-semibold leading-tight tracking-tight text-secondary sm:text-5xl lg:text-6xl">
              Rubric grading, with faculty in control
            </h1>

            <p className="max-w-xl text-base text-muted-fg sm:text-lg lg:text-xl">
              AI drafts the scores. Faculty decide the marks.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link href="/login">
                <Button variant="primary" size="lg">
                  Sign in
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-surface px-5 text-sm font-medium text-fg transition-colors hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                How it works
              </a>
            </div>

            <ul
              aria-label="Key guarantees"
              className="grid gap-3 border-t border-border pt-5 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-border"
            >
              {HERO_CHIPS.map((chip, idx) => (
                <li
                  key={chip}
                  className={`flex items-center gap-2 text-xs font-medium text-fg ${
                    idx > 0 ? 'sm:pl-4' : ''
                  } ${idx < HERO_CHIPS.length - 1 ? 'sm:pr-4' : ''}`}
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 bg-primary"
                  />
                  <span>{chip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5">
            <figure className="mx-auto w-full max-w-md rounded-xl border border-border bg-bg p-3.5 lg:ml-auto lg:mr-0 lg:max-w-none">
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
              <figcaption className="mt-3 px-1 text-xs text-muted-fg">
                Thiagarajar College of Engineering, Madurai
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
