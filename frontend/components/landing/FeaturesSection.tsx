import {
  ClipboardList,
  Clock,
  EyeOff,
  FileSearch,
  History,
  SlidersHorizontal,
} from 'lucide-react';

const FEATURE_LIST = [
  {
    icon: ClipboardList,
    title: 'Weighted rubrics & core idea',
    description:
      'Faculty define per-criterion maximum marks, evaluation core ideas, and optional calibration samples. Rubric totals are validated against assignment maximums before saving.',
  },
  {
    icon: FileSearch,
    title: 'Written, report & form support',
    description:
      'Accepts PDF and Word (.docx) submissions with OCR fallback for scanned work, alongside Google Form links for individual or group team assignments.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Evidence-backed AI scoring',
    description:
      'Submissions are wrapped in untrusted <student_submission> tags and scored per criterion with quoted document evidence, reasoning, and confidence flags.',
  },
  {
    icon: Clock,
    title: 'Deterministic late penalties',
    description:
      'Model totals are never trusted directly. Criterion sums, daily late penalties, penalty caps, and hard cutoff windows are computed deterministically in backend code.',
  },
  {
    icon: EyeOff,
    title: 'Strict release gate',
    description:
      'Student endpoints enforce marks.released_at at the API layer. Students never see draft assignments, unreleased marks, AI scores, or AI labels unless enabled.',
  },
  {
    icon: History,
    title: 'Immutable faculty oversight',
    description:
      'Original AI marks remain untouched while faculty edits write to final marks. Every status, rubric, and score change records an entry in the audit log.',
  },
] as const;

export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-20 border-b border-border bg-bg py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <div className="h-1 w-14 rounded-full bg-accent" aria-hidden="true" />
          <h2 className="font-heading text-2xl font-semibold text-fg sm:text-3xl">
            Core capabilities built for academic rigor
          </h2>
          <p className="text-base leading-relaxed text-muted-fg">
            Every workflow separates AI assistance from final grading authority, pairing clear
            rubric transparency for students with complete auditability for faculty.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURE_LIST.map((feature, idx) => {
            const Icon = feature.icon;
            const useYellow = idx % 2 === 1;
            return (
              <article
                key={feature.title}
                className="rounded-lg border border-border bg-surface p-6 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${
                      useYellow ? 'bg-accent/25 text-primary' : 'bg-primary/10 text-primary'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-heading text-base font-semibold text-fg">
                    {feature.title}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-muted-fg">{feature.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
