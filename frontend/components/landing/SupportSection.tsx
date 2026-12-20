'use client';

import { type KeyboardEvent, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Mail, Minus, Plus, Search } from 'lucide-react';

type FaqCategory = 'all' | 'access' | 'grading' | 'submissions';

const CATEGORY_TABS: readonly { id: FaqCategory; label: string }[] = [
  { id: 'all', label: 'All FAQs' },
  { id: 'access', label: 'Access' },
  { id: 'grading', label: 'Grading' },
  { id: 'submissions', label: 'Submissions' },
];

const FAQS: readonly {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  q: string;
  a: string;
}[] = [
  {
    id: 'sign-in',
    category: 'access',
    q: 'Who can sign in?',
    a: 'Only active @tce.edu and @student.tce.edu accounts added by the admin can sign in.',
  },
  {
    id: 'release-gate',
    category: 'grading',
    q: 'Can students see marks before release?',
    a: 'No. The API blocks all marks, reasons, and draft scores until faculty release them.',
  },
  {
    id: 'file-formats',
    category: 'submissions',
    q: 'Which file formats are accepted?',
    a: 'PDF and DOCX files up to 20 MB, plus Google Form links. Scanned PDFs use OCR fallback.',
  },
  {
    id: 'late-penalties',
    category: 'grading',
    q: 'How are late penalties calculated?',
    a: 'Each started 24-hour window after the deadline counts as a late day, capped by the assignment limit.',
  },
];

export function SupportSection() {
  const [category, setCategory] = useState<FaqCategory>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const filteredFaqs = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return FAQS.filter((item) => {
      const matchesCategory = category === 'all' || item.category === category;
      if (!matchesCategory) return false;
      if (!normalized) return true;
      return (
        item.q.toLowerCase().includes(normalized) ||
        item.a.toLowerCase().includes(normalized)
      );
    });
  }, [category, query]);

  function selectTab(nextCategory: FaqCategory, focusIndex?: number) {
    setCategory(nextCategory);
    setOpenId(null);
    if (focusIndex !== undefined) {
      tabRefs.current[focusIndex]?.focus();
    }
  }

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex = index;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % CATEGORY_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + CATEGORY_TABS.length) % CATEGORY_TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = CATEGORY_TABS.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    selectTab(CATEGORY_TABS[nextIndex].id, nextIndex);
  }

  return (
    <section
      id="support"
      className="flex min-h-[calc(100svh-4rem)] scroll-mt-16 flex-col justify-center border-b border-border bg-surface py-16"
    >
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:items-start lg:gap-16 lg:px-8">
        <div className="space-y-8 lg:col-span-5">
          <h2 className="font-heading text-4xl font-semibold leading-[1.08] tracking-tight text-secondary sm:text-5xl lg:text-6xl">
            Answers before you start.
          </h2>

          <a
            href="mailto:admin@tce.edu"
            className="group flex max-w-sm items-center justify-between gap-4 rounded-2xl border border-primary/15 bg-primary/5 p-5 transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <span className="flex items-center gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-primary">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="space-y-0.5 text-left">
                <span className="block text-sm font-semibold text-fg">
                  Contact the admin
                </span>
                <span className="block text-sm text-muted-fg">
                  admin@tce.edu
                </span>
              </span>
            </span>
            <ArrowUpRight
              className="h-5 w-5 shrink-0 text-primary transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </a>
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-fg"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search FAQs"
              aria-label="Search FAQs"
              className="h-12 w-full rounded-full border border-border bg-bg pl-11 pr-5 text-sm text-fg placeholder:text-muted-fg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            />
          </div>

          <div
            role="tablist"
            aria-label="FAQ categories"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border"
          >
            {CATEGORY_TABS.map((tab, idx) => {
              const isSelected = category === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`faq-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls="faq-tabpanel"
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => selectTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`-mb-px border-b-2 pb-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                    isSelected
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-fg hover:text-fg'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            id="faq-tabpanel"
            role="tabpanel"
            aria-labelledby={`faq-tab-${category}`}
            className="divide-y divide-border"
          >
            {filteredFaqs.length === 0 ? (
              <p className="py-8 text-sm text-muted-fg">
                No matching questions found.
              </p>
            ) : (
              filteredFaqs.map((item) => {
                const isOpen = openId === item.id;
                const triggerId = `faq-trigger-${item.id}`;
                const panelId = `faq-panel-${item.id}`;
                return (
                  <div key={item.id}>
                    <h3>
                      <button
                        id={triggerId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenId(isOpen ? null : item.id)}
                        className="flex w-full items-center justify-between gap-4 py-5 text-left text-base font-medium text-fg transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface lg:py-6 lg:text-lg"
                      >
                        <span>{item.q}</span>
                        {isOpen ? (
                          <Minus
                            className="h-5 w-5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                        ) : (
                          <Plus
                            className="h-5 w-5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </h3>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      hidden={!isOpen}
                      className="pb-5 text-sm leading-relaxed text-muted-fg lg:pb-6 lg:text-base"
                    >
                      {item.a}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
