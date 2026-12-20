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
    <section
      id="support"
      className="scroll-mt-20 border-b border-border bg-surface py-16"
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-start lg:px-8">
        <div className="space-y-4 lg:col-span-4">
          <div className="space-y-2">
            <h2 className="font-heading text-2xl font-semibold text-secondary sm:text-3xl">
              Support
            </h2>
            <p className="text-sm text-muted-fg">
              Questions about accounts or access?
            </p>
          </div>

          <a
            href="mailto:admin@tce.edu"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>admin@tce.edu</span>
          </a>
        </div>

        <div className="lg:col-span-8">
          <div className="divide-y divide-border border-y border-border">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              const triggerId = `faq-trigger-${idx}`;
              const panelId = `faq-panel-${idx}`;
              return (
                <div key={item.q}>
                  <h3>
                    <button
                      id={triggerId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIdx(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left text-base font-medium text-fg transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-muted-fg transition-transform duration-150 motion-reduce:transition-none ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    hidden={!isOpen}
                    className="pb-4 text-sm text-muted-fg"
                  >
                    {item.a}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
