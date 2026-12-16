'use client';

import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAdminAuditLog } from '@/lib/queries/admin';

export default function AdminAuditLogPage() {
  const { data, isLoading, isError, error, refetch } = useAdminAuditLog();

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-fg">Audit log</h1>
        <p className="mt-1 text-sm text-muted-fg">{logs.length} recorded events</p>
      </div>

      {logs.length === 0 ? (
        <EmptyState title="No audit events" description="Actions will appear here once recorded." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-bg text-xs text-muted-fg">
              <tr>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Entity</th>
                <th className="px-4 py-3 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((row) => (
                <tr key={row.id} className="hover:bg-bg/50">
                  <td className="px-4 py-3 font-medium text-fg">{row.action}</td>
                  <td className="px-4 py-3 text-xs text-muted-fg">
                    {row.entity_type} {row.entity_id ? `(${row.entity_id.slice(0, 8)})` : ''}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-fg">
                    {new Date(row.created_at).toLocaleString()}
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
