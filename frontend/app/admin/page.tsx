import { AppShell, PageHeader } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';

const DEMO_USERS = [
  { name: 'Dr. Kavitha R.', email: 'kavitha@tce.edu', role: 'Faculty', status: 'Active' },
  { name: 'Arjun S.', email: 'arjun22cs@tce.edu', role: 'Student', status: 'Active' },
  { name: 'Priya M.', email: 'priya22cs@tce.edu', role: 'Student', status: 'Active' },
];

export default function AdminUsersPage() {
  return (
    <AppShell role="admin">
      <PageHeader
        title="Users & Roster"
        description="Manage @tce.edu accounts and bulk CSV imports."
        action={<Button size="sm">Import CSV</Button>}
      />

      <div className="overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-bg text-xs font-medium text-muted-fg">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {DEMO_USERS.map((u) => (
              <tr key={u.email} className="hover:bg-bg/60">
                <td className="px-4 py-3 font-medium text-fg">{u.name}</td>
                <td className="px-4 py-3 text-muted-fg">{u.email}</td>
                <td className="px-4 py-3 text-fg">{u.role}</td>
                <td className="px-4 py-3 text-success font-medium">{u.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
