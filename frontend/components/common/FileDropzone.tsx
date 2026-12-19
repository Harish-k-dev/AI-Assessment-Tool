'use client';

import { useRef, useState } from 'react';
import { FileCheck2, RefreshCw, UploadCloud, X } from 'lucide-react';
import { FieldError } from '@/components/common/FieldError';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

interface FileDropzoneProps {
  accept?: string[];
  maxMb?: number;
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
  disabled?: boolean;
  externalError?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx + 1).toUpperCase() : 'FILE';
}

export function FileDropzone({
  accept = ['.pdf', '.docx'],
  maxMb = 20,
  selectedFile,
  onFileSelect,
  disabled = false,
  externalError,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState('');

  const validateAndSelect = (file: File | undefined) => {
    setLocalError('');
    if (!file) return;

    const lower = file.name.toLowerCase();
    const validExt = accept.some((ext) => lower.endsWith(ext.toLowerCase()));
    if (!validExt) {
      setLocalError(`Unsupported file type. Please choose a ${accept.join(' or ')} file.`);
      onFileSelect(null);
      return;
    }

    if (file.size > maxMb * 1024 * 1024) {
      setLocalError(`File exceeds the ${maxMb} MB maximum size limit.`);
      onFileSelect(null);
      return;
    }

    onFileSelect(file);
  };

  const errorMessage = externalError || localError;

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept={accept.join(',')}
        disabled={disabled}
        className="sr-only"
        aria-label="Choose submission file"
        onChange={(e) => {
          validateAndSelect(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {!selectedFile ? (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!disabled) validateAndSelect(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            'rounded-xl border-2 border-dashed px-6 py-9 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            dragging
              ? 'border-primary bg-primary/10 scale-[1.01]'
              : 'border-border bg-bg/70 hover:border-primary/60 hover:bg-bg',
            disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
          )}
        >
          <div className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-surface text-primary shadow-sm transition-transform duration-200 group-hover:-translate-y-0.5">
            <UploadCloud className="h-8 w-8" aria-hidden="true" />
          </div>

          <h3 className="font-heading text-xl font-semibold text-secondary">
            {dragging ? 'Drop your file to attach' : 'Drag and drop your assignment file'}
          </h3>
          <p className="mt-2 text-[15px] text-muted-fg">
            Supported formats: <span className="font-semibold text-fg">PDF</span> or{' '}
            <span className="font-semibold text-fg">DOCX</span> • Maximum size{' '}
            <span className="font-semibold text-fg tabular-nums">{maxMb} MB</span>
          </p>

          <div className="mt-6 flex justify-center">
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
              className="min-h-[48px] px-6 text-base font-semibold rounded-xl"
            >
              Choose file
            </Button>
          </div>
        </div>
      ) : (
        <div className="animate-scale-in flex flex-col gap-3 rounded-xl border border-success/40 bg-success/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-success/15 text-success">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-fg">{selectedFile.name}</p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-fg">
                <span className="rounded bg-surface px-1.5 py-0.5 font-medium text-fg border border-border">
                  {fileExtension(selectedFile.name)}
                </span>
                <span className="tabular-nums">{formatBytes(selectedFile.size)}</span>
                <span className="text-success font-medium">Ready to submit</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg transition-colors disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Replace
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setLocalError('');
                onFileSelect(null);
              }}
              aria-label="Remove selected file"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-danger hover:bg-danger/10 transition-colors disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          </div>
        </div>
      )}

      <FieldError message={errorMessage} />
    </div>
  );
}
