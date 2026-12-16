'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAdminUsers, useCreateAdminUser } from '@/lib/queries/admin';

export default function AdminUsersPage() {
  const { data, isLoading, isError, error, refetch } = useAdminUsers();
  const createUser = useCreateAdminUser();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'STUDENT' | 'FACULTY' | 'ADMIN'>('STUDENT');
  const [msg, setMsg] = useState<string | null>(null);

  if (isLoading) return <CardSkeletonList count={3} />;
  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Unable to load users.'}
        onRetry={() => refetch()}
      />
    );
  }

  const users = data?.items ?? [];

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    createUser.mutate(
      { email: email.trim(), name: name.trim(), role, password: 'testuser' },
      {
        onSuccess: () => {
          setEmail('');
          setName('');
          setMsg('User added.');
        },
        onError: (err) => setMsg(err instanceof Error ? err.message : 'Failed to add user.'),
      }
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-fg">Users & roster</h1>
        <p className="mt-1 text-sm text-muted-fg">{users.length} registered accounts</p>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-lg border border-border bg-surface p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[180px]">
          <label htmlFor="u-name" className="block text-xs font-medium text-fg mb-1">
            Name
          </label>
          <input
            id="u-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-md border border-border bg-bg px-3 py-1.5 text-sm text-fg"
          />
        </div>
        <div className="flex-1 min-w-[200px]">
          <label htmlFor="u-email" className="block text-xs font-medium text-fg mb-1">
            Email
          </label>
          <input
            id="u-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@tce.edu"
            className="w-full rounded-md border border-border bg-bg px-3 py-1.5 text-sm text-fg"
          />
        </div>
        <div>
          <label htmlFor="u-role" className="block text-xs font-medium text-fg mb-1">
            Role
          </label>
          <select
            id="u-role"
            value={role}
            onChange={(e) => setRole(e.target.value as 'STUDENT' | 'FACULTY' | 'ADMIN')}
            className="rounded-md border border-border bg-bg px-3 py-1.5 text-sm text-fg"
          >
            <option value="STUDENT">Student</option>
            <option value="FACULTY">Faculty</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
        <Button type="submit" disabled={createUser.isPending}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add user
        </Button>
      </form>

      {msg && (
        <div className="rounded-md border border-border bg-surface px-4 py-2 text-sm text-fg">
          {msg}
        </div>
      )}

      {users.length === 0 ? (
        <EmptyState title="No users found" description="Add a user above to get started." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-bg text-xs text-muted-fg">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-bg/50">
                  <td className="px-4 py-3 font-medium text-fg">{u.name}</td>
                  <td className="px-4 py-3 text-muted-fg">{u.email}</td>
                  <td className="px-4 py-3 text-xs text-fg">{u.role}</td>
                  <td className="px-4 py-3 text-xs text-muted-fg">
                    {u.is_active ? 'Active' : 'Inactive'}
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
