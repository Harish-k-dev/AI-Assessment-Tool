'use client';

import { useState } from 'react';
import { ChevronDown, Mail } from 'lucide-react';

const FAQS = [
  {
    q: 'Who can sign in?',
    a: 'Only active @tce.edu and @student.tce.edu accounts added by the admin can sign in.',
  },
  {
    q: 'Can students see marks before release?',
    a: 'No. The API blocks all marks, reasons, and draft scores until faculty release them.',
  },
  {
    q: 'Which file formats are accepted?',
    a: 'PDF and DOCX files up to 20 MB, plus Google Form links. Scanned PDFs use OCR fallback.',
  },
  {
    q: 'How are late penalties calculated?',
    a: 'Each started 24-hour window after the deadline counts as a late day, capped by the assignment limit.',
  },
] as const;

export function SupportSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="support" className="scroll-mt-20 border-b border-border bg-surface py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 grid gap-10 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-4">
          <h2 className="font-heading text-2xl font-semibold text-fg sm:text-3xl">
            Support
          </h2>

          <div className="rounded-xl border border-border bg-bg p-5 flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="space-y-1 text-sm">
              <p className="font-medium text-fg">Admin desk</p>
              <a
                href="mailto:admin@tce.edu"
                className="text-primary hover:underline"
              >
                admin@tce.edu
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          <div className="divide-y divide-border rounded-xl border border-border bg-surface">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-fg transition-colors hover:bg-bg"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted-fg transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-muted-fg">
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
