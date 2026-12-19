'use client';

import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatDateTime, formatMarks, humanizeAssignmentType } from '@/format';
import type { SubjectOut } from '@/lib/types';
import type { AssignmentStatus } from '@/status';

export interface ReviewRubricItem {
  id: string;
  name: string;
  maxMarks: number;
}

export interface AssignmentReviewProps {
  subject: SubjectOut | undefined;
  title: string;
  type: 'REPORT' | 'WRITTEN' | 'GFORM';
  instructions: string;
  coreIdea: string;
  deadline: string;
  maxMarks: number;
  latePenaltyPerDay: number;
  hardCutoffDays: number | '';
  isGroup: boolean;
  maxGroupSize: number;
  rubric: ReviewRubricItem[];
  rubricTotal: number;
  rubricMatches: boolean;
  validationIssues: string[];
  currentStatus: AssignmentStatus | null;
  saving: boolean;
  errorMsg: string | null;
  onSaveOnly: () => void;
  onSaveAndPublish: () => void;
}

export function AssignmentReviewStep({
  subject,
  title,
  type,
  instructions,
  coreIdea,
  deadline,
  maxMarks,
  latePenaltyPerDay,
  hardCutoffDays,
  isGroup,
  maxGroupSize,
  rubric,
  rubricTotal,
  rubricMatches,
  validationIssues,
  currentStatus,
  saving,
  errorMsg,
  onSaveOnly,
  onSaveAndPublish,
}: AssignmentReviewProps) {
  const isAlreadyPublished =
    currentStatus !== null && currentStatus !== 'DRAFT' && currentStatus !== 'SAVED';
  const canProceed = validationIssues.length === 0;
  const deadlineIso = deadline ? new Date(deadline).toISOString() : null;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-md border border-border bg-bg p-4">
          <h2 className="font-heading text-sm font-semibold text-fg">Course and basics</h2>
          <dl className="grid gap-3 text-sm">
            <div>
              <dt className="text-xs text-muted-fg">Course</dt>
              <dd className="font-medium text-fg">
                {subject ? `${subject.code} — ${subject.name}` : 'No course selected'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-fg">Assignment title</dt>
              <dd className="font-medium text-fg">{title.trim() || 'Not provided'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-fg">Assignment type</dt>
              <dd className="font-medium text-fg">{humanizeAssignmentType(type)}</dd>
            </div>
          </dl>
        </section>

        <section className="space-y-4 rounded-md border border-border bg-bg p-4">
          <h2 className="font-heading text-sm font-semibold text-fg">Settings</h2>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-muted-fg">Deadline</dt>
              <dd className="font-medium text-fg">{formatDateTime(deadlineIso)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-fg">Maximum marks</dt>
              <dd className="font-medium text-fg tabular-nums">{formatMarks(maxMarks)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-fg">Late penalty</dt>
              <dd className="font-medium text-fg tabular-nums">
                {Number(latePenaltyPerDay) > 0
                  ? `${formatMarks(latePenaltyPerDay)} marks/day`
                  : 'No late penalty'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-fg">Hard cutoff</dt>
              <dd className="font-medium text-fg tabular-nums">
                {hardCutoffDays === '' ? 'No cutoff' : `${hardCutoffDays} days`}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-muted-fg">Submission mode</dt>
              <dd className="font-medium text-fg">
                {isGroup ? `Group assignment (max ${maxGroupSize} per team)` : 'Individual'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="space-y-3 rounded-md border border-border bg-bg p-4 lg:col-span-2">
          <h2 className="font-heading text-sm font-semibold text-fg">
            Instructions and core idea
          </h2>
          <div className="grid gap-4 md:grid-cols-2 text-sm">
            <div>
              <p className="text-xs text-muted-fg">Instructions for students</p>
              <p className="mt-1 whitespace-pre-wrap text-fg">
                {instructions.trim() || 'None provided'}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-fg">Core idea (used for evaluation)</p>
              <p className="mt-1 whitespace-pre-wrap text-fg">
                {coreIdea.trim() || 'Not provided'}
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3 rounded-md border border-border bg-bg p-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-sm font-semibold text-fg">Rubric criteria</h2>
            <span
              className={`text-xs font-medium tabular-nums ${
                rubricMatches ? 'text-success' : 'text-danger'
              }`}
            >
              Total: {formatMarks(rubricTotal)} / {formatMarks(maxMarks)} marks
            </span>
          </div>
          {rubric.length === 0 ? (
            <p className="text-sm text-muted-fg">No rubric criteria added.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-fg">
                    <th className="py-2 pr-3 font-medium">#</th>
                    <th className="py-2 pr-3 font-medium">Criterion</th>
                    <th className="py-2 text-right font-medium">Max marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rubric.map((c, idx) => (
                    <tr key={c.id}>
                      <td className="py-2 pr-3 text-xs text-muted-fg tabular-nums">{idx + 1}</td>
                      <td className="py-2 pr-3 text-fg">{c.name.trim() || 'Untitled criterion'}</td>
                      <td className="py-2 text-right font-medium text-fg tabular-nums">
                        {formatMarks(c.maxMarks)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {validationIssues.length > 0 ? (
        <div
          role="status"
          className="rounded-md border border-warning/40 bg-warning/10 p-4 text-sm text-fg space-y-1.5"
        >
          <p className="flex items-center gap-2 font-medium text-warning">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            Complete these checks before saving or publishing:
          </p>
          <ul className="list-disc pl-6 text-xs text-muted-fg space-y-1">
            {validationIssues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-md border border-success/40 bg-success/10 px-4 py-3 text-sm text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>All checks passed. Ready to save or publish.</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {errorMsg}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {isAlreadyPublished ? (
          <Button type="button" disabled={!canProceed || saving} onClick={onSaveOnly}>
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              disabled={!canProceed || saving}
              onClick={onSaveOnly}
            >
              {saving ? 'Saving...' : 'Save'}
            </Button>
            <Button
              type="button"
              disabled={!canProceed || saving}
              onClick={onSaveAndPublish}
            >
              {saving ? 'Publishing...' : 'Save and publish'}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
