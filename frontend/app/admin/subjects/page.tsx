'use client';

import { useState } from 'react';
import { Copy, Plus, Search } from 'lucide-react';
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
  const [search, setSearch] = useState('');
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
  const filtered = subjects.filter((s) => {
    const q = search.trim().toLowerCase();
    return !q || s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q);
  });

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    createSubject.mutate(
      { code: code.trim().toUpperCase(), name: name.trim() },
      {
        onSuccess: () => {
          setCode('');
          setName('');
          setMsg('Subject created successfully.');
        },
        onError: (err) => setMsg(err instanceof Error ? err.message : 'Failed to create subject.'),
      }
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-fg">Subjects</h1>
          <p className="mt-1 text-sm text-muted-fg">{subjects.length} subjects configured</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-fg" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subjects..."
            aria-label="Search subjects"
            className="h-10 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-fg"
          />
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-lg border border-border bg-surface p-4 flex flex-wrap items-end gap-3"
      >
        <div className="w-44">
          <label htmlFor="s-code" className="block text-sm font-medium text-fg mb-1">
            Code
          </label>
          <input
            id="s-code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. 22CS510"
            className="h-10 w-full rounded-md border border-muted-fg/40 bg-bg px-3 text-sm text-fg"
          />
        </div>
        <div className="flex-1 min-w-[220px]">
          <label htmlFor="s-name" className="block text-sm font-medium text-fg mb-1">
            Subject name
          </label>
          <input
            id="s-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Computer Networks"
            className="h-10 w-full rounded-md border border-muted-fg/40 bg-bg px-3 text-sm text-fg"
          />
        </div>
        <Button type="submit" disabled={createSubject.isPending} className="h-10">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add subject
        </Button>
      </form>

      {msg && (
        <div className="rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-fg">
          {msg}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState title="No subjects found" description="Create a subject above." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-bg text-xs text-muted-fg">
              <tr>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium text-right">Reference ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-bg/50">
                  <td className="px-4 py-3 font-mono text-sm text-fg">{s.code}</td>
                  <td className="px-4 py-3 text-sm font-medium text-fg">{s.name}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(s.id)}
                      title="Copy subject ID"
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-muted-fg hover:bg-bg hover:text-fg"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy ID
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
