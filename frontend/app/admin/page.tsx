'use client';

import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAdminUsers, useCreateAdminUser } from '@/lib/queries/admin';

const ROLE_BADGE: Record<string, string> = {
  ADMIN: 'bg-primary/15 text-primary',
  FACULTY: 'bg-secondary/15 text-secondary',
  STUDENT: 'bg-accent/20 text-accent-fg',
};

export default function AdminUsersPage() {
  const { data, isLoading, isError, error, refetch } = useAdminUsers();
  const createUser = useCreateAdminUser();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'STUDENT' | 'FACULTY' | 'ADMIN'>('STUDENT');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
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
  const filtered = users.filter((u) => {
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const normalized = email.trim().toLowerCase();
    if (role === 'STUDENT' && !normalized.endsWith('@student.tce.edu')) {
      setMsg('Student email must end with @student.tce.edu.');
      return;
    }
    if (role !== 'STUDENT' && !normalized.endsWith('@tce.edu')) {
      setMsg('Faculty and admin emails must end with @tce.edu.');
      return;
    }
    createUser.mutate(
      { email: normalized, name: name.trim(), role, password: 'testuser' },
      {
        onSuccess: () => {
          setEmail('');
          setName('');
          setMsg('User added with temporary password "testuser".');
        },
        onError: (err) => setMsg(err instanceof Error ? err.message : 'Failed to add user.'),
      }
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-secondary sm:text-[28px]">
            Users & roster
          </h1>
          <p className="mt-1 text-sm text-muted-fg tabular-nums">{filtered.length} accounts shown</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative w-56">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-fg" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users..."
              aria-label="Search users"
              className="h-10 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-fg"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by role"
            className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-fg"
          >
            <option value="ALL">All roles</option>
            <option value="STUDENT">Student</option>
            <option value="FACULTY">Faculty</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
      </header>

      <form
        onSubmit={handleAdd}
        className="rounded-lg border border-border bg-surface p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[180px]">
          <label htmlFor="u-name" className="block text-sm font-medium text-fg mb-1">
            Name
          </label>
          <input
            id="u-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="h-10 w-full rounded-md border border-muted-fg/40 bg-bg px-3 text-sm text-fg"
          />
        </div>
        <div className="flex-1 min-w-[200px]">
          <label htmlFor="u-email" className="block text-sm font-medium text-fg mb-1">
            Email
          </label>
          <input
            id="u-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={role === 'STUDENT' ? 'name@student.tce.edu' : 'name@tce.edu'}
            className="h-10 w-full rounded-md border border-muted-fg/40 bg-bg px-3 text-sm text-fg"
          />
        </div>
        <div>
          <label htmlFor="u-role" className="block text-sm font-medium text-fg mb-1">
            Role
          </label>
          <select
            id="u-role"
            value={role}
            onChange={(e) => setRole(e.target.value as 'STUDENT' | 'FACULTY' | 'ADMIN')}
            className="h-10 rounded-md border border-muted-fg/40 bg-bg px-3 text-sm text-fg"
          >
            <option value="STUDENT">Student</option>
            <option value="FACULTY">Faculty</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
        <Button type="submit" disabled={createUser.isPending} className="h-10">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add user
        </Button>
      </form>

      {msg && (
        <div className="rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-fg">
          {msg}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState title="No users found" description="Add a user above or clear filters." />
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
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-bg/50">
                  <td className="px-4 py-3 font-medium text-fg">{u.name}</td>
                  <td className="px-4 py-3 text-muted-fg">{u.email}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        ROLE_BADGE[u.role] ?? 'bg-border text-fg'
                      }`}
                    >
                      {u.role.charAt(0) + u.role.slice(1).toLowerCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        u.is_active ? 'bg-success/15 text-success' : 'bg-border text-muted-fg'
                      }`}
                    >
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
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
