'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAdminSubjects, useCreateAdminSubject } from '@/lib/queries/admin';

export default function AdminSubjectsPage() {
  const { data, isLoading, isError, error, refetch } = useAdminSubjects();
  const createSubject = useCreateAdminSubject();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  if (isLoading) return <CardSkeletonList count={3} />;
  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Unable to load subjects.'}
        onRetry={() => refetch()}
      />
    );
  }

  const subjects = data?.items ?? [];

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    createSubject.mutate(
      { code: code.trim(), name: name.trim() },
      {
        onSuccess: () => {
          setCode('');
          setName('');
          setMsg('Subject created.');
        },
        onError: (err) => setMsg(err instanceof Error ? err.message : 'Failed to create subject.'),
      }
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-fg">Subjects</h1>
        <p className="mt-1 text-sm text-muted-fg">{subjects.length} subjects configured</p>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-lg border border-border bg-surface p-4 flex flex-wrap items-end gap-3"
      >
        <div className="w-40">
          <label htmlFor="s-code" className="block text-xs font-medium text-fg mb-1">
            Code
          </label>
          <input
            id="s-code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="22CS410"
            className="w-full rounded-md border border-border bg-bg px-3 py-1.5 text-sm text-fg"
          />
        </div>
        <div className="flex-1 min-w-[220px]">
          <label htmlFor="s-name" className="block text-xs font-medium text-fg mb-1">
            Subject name
          </label>
          <input
            id="s-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Database Management Systems"
            className="w-full rounded-md border border-border bg-bg px-3 py-1.5 text-sm text-fg"
          />
        </div>
        <Button type="submit" disabled={createSubject.isPending}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add subject
        </Button>
      </form>

      {msg && (
        <div className="rounded-md border border-border bg-surface px-4 py-2 text-sm text-fg">
          {msg}
        </div>
      )}

      {subjects.length === 0 ? (
        <EmptyState title="No subjects found" description="Create a subject above." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-bg text-xs text-muted-fg">
              <tr>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {subjects.map((s) => (
                <tr key={s.id} className="hover:bg-bg/50">
                  <td className="px-4 py-3 font-mono text-xs text-fg">{s.code}</td>
                  <td className="px-4 py-3 font-medium text-fg">{s.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-fg">{s.id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
