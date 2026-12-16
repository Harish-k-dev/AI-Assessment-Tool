'use client';

import { useState } from 'react';
import { Download, Search } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateTime } from '@/format';
import { useAdminAuditLog } from '@/lib/queries/admin';

function humanizeAction(action: string): string {
  return action
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export default function AdminAuditLogPage() {
  const { data, isLoading, isError, error, refetch } = useAdminAuditLog();
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('ALL');

  if (isLoading) return <CardSkeletonList count={3} />;
  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Unable to load audit log.'}
        onRetry={() => refetch()}
      />
    );
  }

  const logs = data?.items ?? [];
  const entityTypes = ['ALL', ...Array.from(new Set(logs.map((l) => l.entity_type)))];
  const filtered = logs.filter((l) => {
    const matchesEntity = entityFilter === 'ALL' || l.entity_type === entityFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.entity_type.toLowerCase().includes(q) ||
      (l.entity_id ?? '').toLowerCase().includes(q);
    return matchesEntity && matchesSearch;
  });

  function exportCsv() {
    const header = 'Action,Entity Type,Entity ID,Actor ID,Timestamp\n';
    const rows = filtered
      .map(
        (r) =>
          `"${humanizeAction(r.action)}","${r.entity_type}","${r.entity_id ?? ''}","${
            r.actor_id ?? ''
          }","${formatDateTime(r.created_at)}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'audit-log.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-fg">Audit log</h1>
          <p className="mt-1 text-sm text-muted-fg">{filtered.length} recorded events</p>
        </div>
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={filtered.length === 0}>
          <Download className="h-4 w-4" aria-hidden="true" />
          Export CSV
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-fg" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search action or entity..."
            aria-label="Search audit log"
            className="h-10 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-fg"
          />
        </div>
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          aria-label="Filter by entity type"
          className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-fg"
        >
          {entityTypes.map((t) => (
            <option key={t} value={t}>
              {t === 'ALL' ? 'All entities' : t}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No audit events" description="No matching events were found." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-bg text-xs text-muted-fg">
              <tr>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">Entity</th>
                <th className="px-4 py-3 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-bg/50">
                  <td className="px-4 py-3 font-medium text-fg">
                    {humanizeAction(row.action)}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-fg">
                    {row.actor_id ? row.actor_id.slice(0, 8) : 'System'}
                  </td>
                  <td className="px-4 py-3 text-sm text-fg">
                    {row.entity_type}
                    {row.entity_id && (
                      <span className="ml-1.5 font-mono text-xs text-muted-fg">
                        #{row.entity_id.slice(0, 8)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-fg whitespace-nowrap">
                    {formatDateTime(row.created_at)}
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
