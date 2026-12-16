'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  useCreateAssignment,
  usePublishAssignment,
  useSaveAssignment,
  useUpdateAssignment,
  useUpdateRubric,
  type FacultyAssignmentDetailOut,
} from '@/lib/queries/faculty';

const SUBJECT_OPTIONS = [
  { id: '7dfadd5d-5864-4b1d-928a-5afc10f50f3a', code: '22CS410', name: 'Design and Analysis of Algorithms' },
  { id: '42ab1f1d-d5f0-418b-97f6-f325a9163308', code: '22CS420', name: 'Operating Systems' },
  { id: '5e57ccd6-f46c-4592-b561-487611420be3', code: 'CS101', name: 'Database Management Systems' },
];

const STEPS = ['Type and basics', 'Core idea', 'Settings', 'Rubric', 'Review and publish'] as const;

interface RubricDraft {
  id: string;
  name: string;
  maxMarks: number;
}

export function AssignmentWizard({
  initial,
  mode,
}: {
  initial?: FacultyAssignmentDetailOut;
  mode: 'create' | 'edit';
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [subjectId, setSubjectId] = useState(initial?.subject_id ?? SUBJECT_OPTIONS[0].id);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [type, setType] = useState<'REPORT' | 'WRITTEN' | 'GFORM'>(
    initial?.type === 'GFORM' ? 'GFORM' : initial?.type === 'WRITTEN' ? 'WRITTEN' : 'REPORT'
  );
  const [instructions, setInstructions] = useState(initial?.instructions ?? '');
  const [coreIdea, setCoreIdea] = useState(initial?.core_idea ?? '');

  const defaultDue = initial?.deadline
    ? initial.deadline.slice(0, 16)
    : new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 16);
  const [deadline, setDeadline] = useState(defaultDue);
  const [maxMarks, setMaxMarks] = useState(initial ? Number(initial.max_marks) : 25);
  const [isGroup, setIsGroup] = useState(initial?.is_group ?? false);
  const [maxGroupSize, setMaxGroupSize] = useState(initial?.max_group_size ?? 3);
  const [latePenaltyPerDay, setLatePenaltyPerDay] = useState(
    initial ? Number(initial.late_penalty_per_day) : 2
  );
  const [hardCutoffDays, setHardCutoffDays] = useState(initial?.hard_cutoff_days ?? 3);

  const [rubric, setRubric] = useState<RubricDraft[]>(
    initial?.criteria?.length
      ? initial.criteria.map((c) => ({
          id: c.id,
          name: c.name,
          maxMarks: Number(c.max_marks),
        }))
      : [
          { id: 'c-1', name: 'Core concepts & accuracy', maxMarks: 15 },
          { id: 'c-2', name: 'Clarity & structure', maxMarks: 10 },
        ]
  );

  const createMutation = useCreateAssignment();
  const updateMutation = useUpdateAssignment(initial?.id ?? '');
  const rubricMutation = useUpdateRubric(initial?.id ?? '');
  const saveMutation = useSaveAssignment(initial?.id ?? '');
  const publishMutation = usePublishAssignment(initial?.id ?? '');

  const rubricTotal = rubric.reduce((sum, c) => sum + (Number(c.maxMarks) || 0), 0);
  const rubricMatches = rubricTotal === Number(maxMarks);
  const canPublish =
    title.trim().length > 0 && coreIdea.trim().length > 0 && rubric.length > 0 && rubricMatches;

  async function handleSave(action: 'draft' | 'publish') {
    setSaving(true);
    setErrorMsg(null);
    try {
      const payload = {
        subject_id: subjectId,
        type,
        title: title.trim() || 'Untitled assignment',
        instructions: instructions.trim() || null,
        core_idea: coreIdea.trim() || null,
        max_marks: Number(maxMarks),
        deadline: deadline ? new Date(deadline).toISOString() : null,
        is_group: isGroup,
        max_group_size: isGroup ? Number(maxGroupSize) : null,
        late_penalty_per_day: Number(latePenaltyPerDay),
        hard_cutoff_days: Number(hardCutoffDays),
      };

      const saved =
        mode === 'edit' && initial
          ? await updateMutation.mutateAsync(payload)
          : await createMutation.mutateAsync(payload);

      if (mode === 'edit' && initial) {
        await rubricMutation.mutateAsync(
          rubric.map((c) => ({ name: c.name || 'Criterion', max_marks: Number(c.maxMarks), levels_json: [] }))
        );
        if (action === 'publish') {
          await saveMutation.mutateAsync();
          await publishMutation.mutateAsync();
        } else {
          await saveMutation.mutateAsync();
        }
      }

      router.push(`/faculty/assignments/${saved.id}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save assignment.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <nav aria-label="Wizard steps" className="flex flex-wrap gap-2">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
              idx === step
                ? 'border-primary bg-primary text-primary-fg'
                : 'border-border bg-surface text-muted-fg hover:text-fg'
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-current text-[11px]">
              {idx < step ? <Check className="h-3 w-3" aria-hidden="true" /> : idx + 1}
            </span>
            {label}
          </button>
        ))}
      </nav>

      <div className="rounded-lg border border-border bg-surface p-6">
        {step === 0 && (
          <div className="space-y-4 max-w-xl">
            <div>
              <label htmlFor="asg-subject" className="block text-sm font-medium text-fg">
                Subject
              </label>
              <select
                id="asg-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              >
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="asg-title" className="block text-sm font-medium text-fg">
                Assignment title
              </label>
              <input
                id="asg-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Importance of Artificial Intelligence"
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
            <div>
              <span className="block text-sm font-medium text-fg">Type</span>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {(['REPORT', 'WRITTEN', 'GFORM'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`rounded-md border px-3 py-2 text-sm font-medium ${
                      type === t
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-bg text-muted-fg hover:text-fg'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4 max-w-2xl">
            <div>
              <label htmlFor="asg-instructions" className="block text-sm font-medium text-fg">
                Instructions for students
              </label>
              <textarea
                id="asg-instructions"
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
            <div>
              <label htmlFor="asg-core-idea" className="block text-sm font-medium text-fg">
                Core idea (used for evaluation)
              </label>
              <textarea
                id="asg-core-idea"
                rows={4}
                value={coreIdea}
                onChange={(e) => setCoreIdea(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-4 sm:grid-cols-2 max-w-2xl">
            <div>
              <label htmlFor="asg-due" className="block text-sm font-medium text-fg">
                Deadline
              </label>
              <input
                id="asg-due"
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
            <div>
              <label htmlFor="asg-max-marks" className="block text-sm font-medium text-fg">
                Maximum marks
              </label>
              <input
                id="asg-max-marks"
                type="number"
                min={1}
                value={maxMarks}
                onChange={(e) => setMaxMarks(Number(e.target.value))}
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
            <div>
              <label htmlFor="asg-late-pen" className="block text-sm font-medium text-fg">
                Late penalty (marks/day)
              </label>
              <input
                id="asg-late-pen"
                type="number"
                min={0}
                value={latePenaltyPerDay}
                onChange={(e) => setLatePenaltyPerDay(Number(e.target.value))}
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
            <div>
              <label htmlFor="asg-cutoff" className="block text-sm font-medium text-fg">
                Hard cutoff (days)
              </label>
              <input
                id="asg-cutoff"
                type="number"
                min={0}
                value={hardCutoffDays}
                onChange={(e) => setHardCutoffDays(Number(e.target.value))}
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
            <div className="sm:col-span-2 flex items-center gap-3 pt-2">
              <input
                id="asg-group"
                type="checkbox"
                checked={isGroup}
                onChange={(e) => setIsGroup(e.target.checked)}
                className="h-4 w-4 rounded border-border"
              />
              <label htmlFor="asg-group" className="text-sm font-medium text-fg">
                Group assignment
              </label>
              {isGroup && (
                <input
                  type="number"
                  min={2}
                  max={6}
                  value={maxGroupSize}
                  onChange={(e) => setMaxGroupSize(Number(e.target.value))}
                  aria-label="Max group size"
                  className="ml-2 w-16 rounded-md border border-border bg-bg px-2 py-1 text-sm text-fg"
                />
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-fg">
                Running total: <strong className="text-fg">{rubricTotal}</strong> / {maxMarks} marks
                {!rubricMatches && ' — must equal maximum marks.'}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setRubric((prev) => [...prev, { id: `c-${Date.now()}`, name: '', maxMarks: 5 }])
                }
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add criterion
              </Button>
            </div>
            <div className="space-y-2.5">
              {rubric.map((c, idx) => (
                <div
                  key={c.id}
                  className="flex flex-col gap-2 rounded-md border border-border bg-bg p-3 sm:flex-row sm:items-center"
                >
                  <span className="text-xs text-muted-fg w-6">#{idx + 1}</span>
                  <input
                    type="text"
                    value={c.name}
                    onChange={(e) =>
                      setRubric((prev) =>
                        prev.map((item) => (item.id === c.id ? { ...item, name: e.target.value } : item))
                      )
                    }
                    placeholder="Criterion name"
                    className="flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
                  />
                  <input
                    type="number"
                    min={1}
                    value={c.maxMarks}
                    onChange={(e) =>
                      setRubric((prev) =>
                        prev.map((item) =>
                          item.id === c.id ? { ...item, maxMarks: Number(e.target.value) } : item
                        )
                      )
                    }
                    className="w-20 rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm text-fg"
                  />
                  <button
                    type="button"
                    onClick={() => setRubric((prev) => prev.filter((item) => item.id !== c.id))}
                    aria-label="Remove criterion"
                    className="rounded p-1.5 text-muted-fg hover:text-fg"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4 max-w-xl">
            <ul className="space-y-2 text-sm text-fg">
              <li>Title: {title || 'Missing'}</li>
              <li>Core idea: {coreIdea.trim() ? 'Provided' : 'Missing'}</li>
              <li>
                Rubric: {rubricTotal} / {maxMarks} marks ({rubricMatches ? 'matches' : 'mismatch'})
              </li>
            </ul>
            {errorMsg && (
              <p className="rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg">
                {errorMsg}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => handleSave('draft')}
              >
                {saving ? 'Saving...' : 'Save draft'}
              </Button>
              {mode === 'edit' && (
                <Button
                  type="button"
                  disabled={!canPublish || saving}
                  onClick={() => handleSave('publish')}
                >
                  Save and publish
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <Link
          href={initial ? `/faculty/assignments/${initial.id}` : '/faculty'}
          className="text-sm text-muted-fg hover:text-fg"
        >
          Cancel
        </Link>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            Previous
          </Button>
          {step < STEPS.length - 1 && (
            <Button
              type="button"
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
            >
              Next
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
