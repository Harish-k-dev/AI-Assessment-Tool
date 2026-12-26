'use client';

import { useState } from 'react';
import { Loader2, Lock, RefreshCw, Send } from 'lucide-react';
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
  closureReason?: string | null;
}

export function SubmitPanel({
  assignmentId,
  acceptsSubmission,
  latestAttempt = null,
  closureReason,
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
        className="rounded-lg border border-border bg-surface p-6"
      >
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-fg" aria-hidden="true" />
          <div>
            <h2 id="submit-closed-heading" className="font-heading text-base font-semibold text-secondary">
              Submissions are closed
            </h2>
            <p className="mt-1 text-sm text-muted-fg">
              {closureReason || 'The submission window or cutoff deadline has passed.'}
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
        className="rounded-lg border border-border bg-surface p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-heading text-base font-semibold text-secondary">
              File uploaded
            </h2>
            <p className="text-sm text-muted-fg tabular-nums">
              Attempt {submittedAttempt.attempt_no} submitted on{' '}
              {formatDateTime(submittedAttempt.submitted_at)}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setServerError('');
              setFile(null);
              setShowResubmit(true);
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Upload new file
          </Button>
        </div>
      </section>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-border bg-surface p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-semibold text-secondary">
            {submittedAttempt ? 'Upload a new file' : 'Submit assignment'}
          </h2>
          <p className="mt-1 text-sm text-muted-fg">
            PDF or DOCX up to 20 MB. Latest attempt counts for marks.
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

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-fg">
          {!file ? 'Select a PDF or DOCX file to submit.' : 'Ready to upload.'}
        </p>
        <Button type="submit" disabled={!file || submitMutation.isPending}>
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
