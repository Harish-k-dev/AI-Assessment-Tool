'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Info, Plus, Trash2 } from 'lucide-react';
import { AssignmentReviewStep } from '@/components/faculty/AssignmentReviewStep';
import { Button } from '@/components/ui/Button';
import { humanizeAssignmentType } from '@/format';
import {
  useCreateAssignment,
  useFacultySubjects,
  usePublishAssignment,
  useSaveAssignment,
  useUpdateAssignment,
  useUpdateRubric,
  type FacultyAssignmentDetailOut,
} from '@/lib/queries/faculty';
import type { AssignmentStatus } from '@/status';

const STEPS = [
  'Course and basics',
  'Core idea',
  'Settings',
  'Rubric',
  'Review and publish',
] as const;

interface RubricDraft {
  id: string;
  name: string;
  maxMarks: number;
}

function toLocalDateTimeInput(iso?: string | null): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 7 * 24 * 3600 * 1000);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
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

  const [persistedId, setPersistedId] = useState<string | null>(initial?.id ?? null);
  const [persistedStatus, setPersistedStatus] = useState<AssignmentStatus | null>(
    initial?.status ?? null
  );

  const {
    data: subjects = [],
    isLoading: subjectsLoading,
    isError: subjectsError,
    refetch: refetchSubjects,
  } = useFacultySubjects();

  const [subjectId, setSubjectId] = useState(initial?.subject_id ?? '');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [type, setType] = useState<'REPORT' | 'WRITTEN' | 'GFORM'>(
    initial?.type === 'GFORM' ? 'GFORM' : initial?.type === 'WRITTEN' ? 'WRITTEN' : 'REPORT'
  );
  const [instructions, setInstructions] = useState(initial?.instructions ?? '');
  const [coreIdea, setCoreIdea] = useState(initial?.core_idea ?? '');

  const [deadline, setDeadline] = useState(() => toLocalDateTimeInput(initial?.deadline));
  const [maxMarks, setMaxMarks] = useState(initial ? Number(initial.max_marks) : 25);
  const [isGroup, setIsGroup] = useState(initial?.is_group ?? false);
  const [maxGroupSize, setMaxGroupSize] = useState(initial?.max_group_size ?? 3);
  const [latePenaltyPerDay, setLatePenaltyPerDay] = useState(
    initial ? Number(initial.late_penalty_per_day) : 2
  );
  const [hardCutoffDays, setHardCutoffDays] = useState<number | ''>(
    initial?.hard_cutoff_days ?? 3
  );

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

  useEffect(() => {
    if (!subjectId && subjects.length > 0) {
      setSubjectId(subjects[0].id);
    }
  }, [subjectId, subjects]);

  const createMutation = useCreateAssignment();
  const updateMutation = useUpdateAssignment(persistedId ?? '');
  const rubricMutation = useUpdateRubric(persistedId ?? '');
  const saveMutation = useSaveAssignment(persistedId ?? '');
  const publishMutation = usePublishAssignment(persistedId ?? '');

  const selectedSubject = subjects.find((s) => s.id === subjectId);
  const rubricTotal = rubric.reduce((sum, c) => sum + (Number(c.maxMarks) || 0), 0);
  const rubricMatches = Math.abs(rubricTotal - Number(maxMarks)) < 0.001;

  const isDraftOrSaved =
    persistedStatus === null || persistedStatus === 'DRAFT' || persistedStatus === 'SAVED';
  const deadlineMs = deadline ? new Date(deadline).getTime() : NaN;

  const validationIssues: string[] = [];
  if (!subjectId) validationIssues.push('Select a course.');
  if (!title.trim()) validationIssues.push('Enter an assignment title.');
  if (!coreIdea.trim()) validationIssues.push('Add the core idea used for evaluation.');
  if (!deadline || Number.isNaN(deadlineMs)) {
    validationIssues.push('Set a deadline.');
  } else if (isDraftOrSaved && deadlineMs <= Date.now()) {
    validationIssues.push('Set a deadline in the future.');
  }
  if (!Number.isFinite(Number(maxMarks)) || Number(maxMarks) <= 0) {
    validationIssues.push('Set maximum marks greater than 0.');
  }
  if (isGroup && (!Number.isFinite(Number(maxGroupSize)) || Number(maxGroupSize) < 2)) {
    validationIssues.push('Set maximum team count to at least 2.');
  }
  if (rubric.length === 0) {
    validationIssues.push('Add at least one rubric criterion.');
  } else {
    if (rubric.some((c) => !c.name.trim())) {
      validationIssues.push('Give every rubric criterion a name.');
    }
    if (!rubricMatches) {
      validationIssues.push(
        `Rubric marks (${rubricTotal}) must equal maximum marks (${maxMarks}).`
      );
    }
  }

  async function handlePersist(action: 'save' | 'publish') {
    setSaving(true);
    setErrorMsg(null);
    try {
      const commonFields = {
        title: title.trim(),
        instructions: instructions.trim() || null,
        core_idea: coreIdea.trim() || null,
        max_marks: Number(maxMarks),
        deadline: deadline ? new Date(deadline).toISOString() : null,
        is_group: isGroup,
        max_group_size: isGroup ? Number(maxGroupSize) : null,
        late_penalty_per_day: Number(latePenaltyPerDay),
        hard_cutoff_days: hardCutoffDays === '' ? null : Number(hardCutoffDays),
      };

      let targetId = persistedId;
      let targetStatus = persistedStatus;

      if (!targetId) {
        const created = await createMutation.mutateAsync({
          subject_id: subjectId,
          type,
          ...commonFields,
        });
        targetId = created.id;
        targetStatus = created.status;
        setPersistedId(created.id);
        setPersistedStatus(created.status);
      } else {
        const updated = await updateMutation.mutateAsync({
          assignmentId: targetId,
          body: commonFields,
        });
        targetStatus = updated.status;
        setPersistedStatus(updated.status);
      }

      await rubricMutation.mutateAsync({
        assignmentId: targetId,
        criteria: rubric.map((c) => ({
          name: c.name.trim() || 'Criterion',
          max_marks: Number(c.maxMarks),
          levels_json: [],
        })),
      });

      if (targetStatus === 'DRAFT') {
        const saved = await saveMutation.mutateAsync(targetId);
        targetStatus = saved.status;
        setPersistedStatus(saved.status);
      }

      if (action === 'publish' && targetStatus === 'SAVED') {
        const published = await publishMutation.mutateAsync(targetId);
        setPersistedStatus(published.status);
      }

      router.push(`/faculty/assignments/${targetId}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save assignment.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {initial?.status === 'PUBLISHED' && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-fg"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <span>
            Students can already see this assignment. Rubric changes apply to the next evaluation.
          </span>
        </div>
      )}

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
                Course
              </label>
              {subjectsLoading ? (
                <p className="mt-1.5 text-sm text-muted-fg">Loading your courses...</p>
              ) : subjectsError ? (
                <div className="mt-1.5 flex items-center gap-3 text-sm text-danger">
                  <span>Unable to load courses.</span>
                  <button
                    type="button"
                    onClick={() => refetchSubjects()}
                    className="font-medium underline"
                  >
                    Retry
                  </button>
                </div>
              ) : subjects.length === 0 ? (
                <p className="mt-1.5 rounded-md border border-border bg-bg px-3 py-2 text-sm text-muted-fg">
                  No courses are assigned to your account yet. Contact an administrator to map your
                  courses.
                </p>
              ) : (
                <>
                  <select
                    id="asg-subject"
                    value={subjectId}
                    disabled={mode === 'edit' || persistedId !== null}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg disabled:opacity-60"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </select>
                  {(mode === 'edit' || persistedId !== null) && (
                    <p className="mt-1 text-xs text-muted-fg">
                      Course cannot be changed after the assignment is created.
                    </p>
                  )}
                </>
              )}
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
                placeholder="e.g. Case study: Sorting algorithms"
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
            <div>
              <span className="block text-sm font-medium text-fg">Assignment type</span>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {(['REPORT', 'WRITTEN', 'GFORM'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={type === t}
                    disabled={mode === 'edit' || persistedId !== null}
                    onClick={() => setType(t)}
                    className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
                      type === t
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-bg text-muted-fg hover:text-fg'
                    }`}
                  >
                    {humanizeAssignmentType(t)}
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
                rows={4}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Describe what students need to submit, format requirements, and expectations."
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
            <div>
              <label htmlFor="asg-core-idea" className="block text-sm font-medium text-fg">
                Core idea (used for evaluation)
              </label>
              <textarea
                id="asg-core-idea"
                rows={5}
                value={coreIdea}
                onChange={(e) => setCoreIdea(e.target.value)}
                placeholder="Key concepts, expected arguments, or solution outline used during evaluation (never shown to students)."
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
                onChange={(e) =>
                  setHardCutoffDays(e.target.value === '' ? '' : Number(e.target.value))
                }
                placeholder="No cutoff"
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-2">
              <div className="flex items-center gap-2.5">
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
              </div>
              {isGroup && (
                <div className="flex items-center gap-2">
                  <label htmlFor="asg-max-group" className="text-sm text-muted-fg">
                    Maximum team count
                  </label>
                  <input
                    id="asg-max-group"
                    type="number"
                    min={2}
                    max={10}
                    value={maxGroupSize}
                    onChange={(e) => setMaxGroupSize(Number(e.target.value))}
                    className="w-20 rounded-md border border-border bg-bg px-2.5 py-1 text-sm text-fg"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-fg">
                Running total: <strong className="text-fg">{rubricTotal}</strong> / {maxMarks}{' '}
                marks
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
            {rubric.length === 0 ? (
              <p className="rounded-md border border-border bg-bg p-4 text-sm text-muted-fg">
                No rubric criteria yet. Add at least one criterion so marks sum to {maxMarks}.
              </p>
            ) : (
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
                      aria-label={`Criterion ${idx + 1} name`}
                      onChange={(e) =>
                        setRubric((prev) =>
                          prev.map((item) =>
                            item.id === c.id ? { ...item, name: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Criterion name"
                      className="flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg"
                    />
                    <input
                      type="number"
                      min={1}
                      aria-label={`Criterion ${idx + 1} max marks`}
                      value={c.maxMarks}
                      onChange={(e) =>
                        setRubric((prev) =>
                          prev.map((item) =>
                            item.id === c.id ? { ...item, maxMarks: Number(e.target.value) } : item
                          )
                        )
                      }
                      className="w-24 rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm text-fg"
                    />
                    <button
                      type="button"
                      onClick={() => setRubric((prev) => prev.filter((item) => item.id !== c.id))}
                      aria-label={`Remove criterion ${idx + 1}`}
                      className="rounded p-1.5 text-muted-fg hover:text-fg"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <AssignmentReviewStep
            subject={selectedSubject}
            title={title}
            type={type}
            instructions={instructions}
            coreIdea={coreIdea}
            deadline={deadline}
            maxMarks={maxMarks}
            latePenaltyPerDay={latePenaltyPerDay}
            hardCutoffDays={hardCutoffDays}
            isGroup={isGroup}
            maxGroupSize={maxGroupSize}
            rubric={rubric}
            rubricTotal={rubricTotal}
            rubricMatches={rubricMatches}
            validationIssues={validationIssues}
            currentStatus={persistedStatus}
            saving={saving}
            errorMsg={errorMsg}
            onSaveOnly={() => handlePersist('save')}
            onSaveAndPublish={() => handlePersist('publish')}
          />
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
