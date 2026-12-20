'use client';

import { useState } from 'react';
import { ChevronDown, FileCheck2, HelpCircle, Mail, ShieldAlert } from 'lucide-react';

const FAQS = [
  {
    q: 'Who can sign in to the platform?',
    a: 'Only active @tce.edu (faculty/admin) and @student.tce.edu (student) accounts provisioned by the TCE administrator can sign in. Course visibility is scoped strictly to assigned faculty and enrolled students.',
  },
  {
    q: 'Can students see AI marks or draft evaluations before release?',
    a: 'No. All student endpoints require marks.released_at to be set by faculty. Unreleased marks, AI draft scores, and evaluation core ideas are blocked at the API layer.',
  },
  {
    q: 'What file formats and limits apply to student submissions?',
    a: 'Written and report assignments accept .pdf and .docx files up to 20 MB per upload. Scanned PDFs automatically fall back to OCR text extraction and flag low-quality scans for manual faculty review.',
  },
  {
    q: 'How are late penalties calculated?',
    a: 'Any submission past the deadline counts each started 24-hour window as a late day, capped by the assignment penalty cap, until the optional hard cutoff days expire.',
  },
] as const;

export function SupportSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="support" className="scroll-mt-20 border-b border-border bg-surface py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-12 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-3">
            <div className="h-1 w-14 rounded-full bg-primary" aria-hidden="true" />
            <h2 className="font-heading text-2xl font-semibold text-fg sm:text-3xl">
              Support & governance
            </h2>
            <p className="text-base leading-relaxed text-muted-fg">
              Need an account enabled, a course enrollment updated, or help with an evaluation
              workflow? Reach out through the institutional administrator desk.
            </p>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-border bg-bg p-4 flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="text-sm space-y-1">
                <p className="font-medium text-fg">Administrator desk</p>
                <p className="text-muted-fg">
                  Account provisioning, course mappings, and password resets:{' '}
                  <a
                    href="mailto:admin@tce.edu"
                    className="font-medium text-primary hover:underline"
                  >
                    admin@tce.edu
                  </a>
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-bg p-4 flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent/25 text-primary">
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="text-sm space-y-1">
                <p className="font-medium text-fg">Submission standards</p>
                <p className="text-muted-fg">
                  Accepted formats: PDF and DOCX up to 20 MB, plus faculty-linked Google Forms.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-bg p-4 flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="text-sm space-y-1">
                <p className="font-medium text-fg">Prompt-injection & file safety</p>
                <p className="text-muted-fg">
                  Student text is isolated inside &lt;student_submission&gt; tags and files are
                  served only through authenticated endpoints.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center gap-2 text-sm font-semibold text-fg">
            <HelpCircle className="h-4 w-4 text-primary" aria-hidden="true" />
            <h3 className="font-heading text-lg font-semibold text-fg">
              Frequently asked questions
            </h3>
          </div>

          <div className="divide-y divide-border rounded-lg border border-border bg-bg">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-fg hover:bg-surface/60 transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-primary transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm leading-relaxed text-muted-fg">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
