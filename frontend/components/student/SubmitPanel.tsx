'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2, Lock, RefreshCw, Send } from 'lucide-react';
import { ApiError } from '@/api';
import { FileDropzone } from '@/components/common/FileDropzone';
import { Button } from '@/components/ui/Button';
import { formatDateTime } from '@/format';
import { useSubmitAssignment } from '@/lib/queries/student';
import type { SubmissionOut } from '@/lib/types';

interface SubmitPanelProps {
  assignmentId: string;
  acceptsSubmission: boolean;
  latestAttempt?: SubmissionOut | null;
}

export function SubmitPanel({
  assignmentId,
  acceptsSubmission,
  latestAttempt = null,
}: SubmitPanelProps) {
  const [file, setFile] = useState<File | null>(null);
  const [serverError, setServerError] = useState('');
  const [lastSuccess, setLastSuccess] = useState<SubmissionOut | null>(null);
  const [showResubmit, setShowResubmit] = useState(false);
  const submitMutation = useSubmitAssignment(assignmentId);

  const submittedAttempt = latestAttempt ?? lastSuccess;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !acceptsSubmission || submitMutation.isPending) return;
    setServerError('');

    try {
      const created = await submitMutation.mutateAsync(file);
      setLastSuccess(created);
      setFile(null);
      setShowResubmit(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Upload failed. Please try again.');
      }
    }
  };

  if (!acceptsSubmission) {
    return (
      <section
        aria-labelledby="submit-closed-heading"
        className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-sm"
      >
        <div className="flex items-start gap-3">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-bg text-muted-fg border border-border">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="submit-closed-heading" className="font-heading text-lg font-semibold text-secondary">
              Submissions are closed
            </h2>
            <p className="mt-1 text-sm text-muted-fg leading-relaxed">
              The submission window or hard cutoff deadline for this assignment has passed.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (submittedAttempt && !showResubmit) {
    return (
      <section
        aria-live="polite"
        className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-sm space-y-4"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success/15 text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading text-lg sm:text-xl font-semibold text-secondary">
                Assignment file uploaded
              </h2>
              <p className="mt-1 text-sm text-muted-fg tabular-nums">
                Attempt #{submittedAttempt.attempt_no} submitted on{' '}
                {formatDateTime(submittedAttempt.submitted_at)}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setServerError('');
              setFile(null);
              setShowResubmit(true);
            }}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Upload new file
          </Button>
        </div>
      </section>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-[20px] sm:text-[22px] font-semibold text-secondary">
            {submittedAttempt ? 'Upload a new file' : 'Submit assignment'}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-muted-fg leading-relaxed">
            Attach your PDF or DOCX file below. If you resubmit before the cutoff, your latest
            attempt counts for marks.
          </p>
        </div>
        {submittedAttempt && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setFile(null);
              setServerError('');
              setShowResubmit(false);
            }}
          >
            Cancel
          </Button>
        )}
      </div>

      <FileDropzone
        accept={['.pdf', '.docx']}
        maxMb={20}
        selectedFile={file}
        onFileSelect={(next) => {
          setServerError('');
          setFile(next);
        }}
        disabled={submitMutation.isPending}
        externalError={serverError}
      />

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-fg">
          {!file ? 'Select a valid PDF or DOCX file to enable submission.' : 'Click Submit assignment to upload.'}
        </p>
        <Button
          type="submit"
          disabled={!file || submitMutation.isPending}
          className="min-h-[54px] w-full sm:w-auto px-8 text-base font-semibold rounded-xl shadow-sm active:scale-[0.985]"
        >
          {submitMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Submitting...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              Submit assignment
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
