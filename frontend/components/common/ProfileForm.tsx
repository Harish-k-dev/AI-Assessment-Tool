'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, UserCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useUpdateProfile } from '@/lib/queries/auth';
import type { UserOut } from '@/lib/types';

interface ProfileFormProps {
  user: UserOut;
  portalRole: 'STUDENT' | 'FACULTY';
}

export function ProfileForm({ user, portalRole }: ProfileFormProps) {
  const updateProfile = useUpdateProfile();
  const [name, setName] = useState(user.name ?? '');
  const [registerNo, setRegisterNo] = useState(user.register_no ?? '');
  const [rollNo, setRollNo] = useState(user.roll_no ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(user.date_of_birth ?? '');
  const [semester, setSemester] = useState(user.semester ? String(user.semester) : '');
  const [department, setDepartment] = useState(user.department ?? '');
  const [section, setSection] = useState(user.section ?? '');
  const [phone, setPhone] = useState(user.phone ?? '');
  const [designation, setDesignation] = useState(user.designation ?? '');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setName(user.name ?? '');
    setRegisterNo(user.register_no ?? '');
    setRollNo(user.roll_no ?? '');
    setDateOfBirth(user.date_of_birth ?? '');
    setSemester(user.semester ? String(user.semester) : '');
    setDepartment(user.department ?? '');
    setSection(user.section ?? '');
    setPhone(user.phone ?? '');
    setDesignation(user.designation ?? '');
  }, [user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavedMsg(null);
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg('Full name is required.');
      return;
    }

    try {
      await updateProfile.mutateAsync({
        name: name.trim(),
        register_no: registerNo.trim() || null,
        roll_no: rollNo.trim() || null,
        date_of_birth: dateOfBirth || null,
        semester: portalRole === 'STUDENT' ? (semester ? Number(semester) : null) : null,
        department: department.trim() || null,
        section: section.trim() || null,
        phone: phone.trim() || null,
        designation: designation.trim() || null,
      });
      setSavedMsg('Profile updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-border bg-surface p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-lg font-semibold text-fg">{user.name}</h2>
            <p className="text-sm text-muted-fg">{user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-fg">
            {portalRole === 'STUDENT' ? 'Student' : 'Faculty'}
          </span>
          <span className="rounded-full border border-border bg-bg px-3 py-1 text-xs font-medium text-fg">
            {user.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-lg border border-border bg-surface p-6 space-y-6"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-fg">
              Full name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>

          <div>
            <label htmlFor="prof-email" className="block text-sm font-medium text-fg">
              TCE email
            </label>
            <input
              id="prof-email"
              type="email"
              disabled
              value={user.email}
              className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-muted-fg opacity-80"
            />
          </div>

          <div>
            <label htmlFor="prof-reg" className="block text-sm font-medium text-fg">
              {portalRole === 'STUDENT' ? 'Register number' : 'Faculty ID / Register number'}
            </label>
            <input
              id="prof-reg"
              type="text"
              value={registerNo}
              onChange={(e) => setRegisterNo(e.target.value)}
              placeholder={portalRole === 'STUDENT' ? 'e.g. 917722C001' : 'e.g. TCEFAC012'}
              className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>

          <div>
            <label htmlFor="prof-roll" className="block text-sm font-medium text-fg">
              Roll number
            </label>
            <input
              id="prof-roll"
              type="text"
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              placeholder="e.g. 22CS001"
              className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>

          <div>
            <label htmlFor="prof-dob" className="block text-sm font-medium text-fg">
              Date of birth
            </label>
            <input
              id="prof-dob"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>

          <div>
            <label htmlFor="prof-dept" className="block text-sm font-medium text-fg">
              Department
            </label>
            <input
              id="prof-dept"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. CSE"
              className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>

          {portalRole === 'STUDENT' && (
            <div>
              <label htmlFor="prof-sem" className="block text-sm font-medium text-fg">
                Semester
              </label>
              <select
                id="prof-sem"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              >
                <option value="">Not specified</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="prof-sec" className="block text-sm font-medium text-fg">
              Section
            </label>
            <input
              id="prof-sec"
              type="text"
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="e.g. A"
              className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-sm font-medium text-fg">
              Phone number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9876543210"
              className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>

          {portalRole === 'FACULTY' && (
            <div>
              <label htmlFor="prof-desig" className="block text-sm font-medium text-fg">
                Designation
              </label>
              <input
                id="prof-desig"
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Assistant Professor"
                className="mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-md border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            {errorMsg}
          </div>
        )}

        {savedMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-md border border-success/40 bg-success/10 px-4 py-3 text-sm text-success"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{savedMsg}</span>
          </div>
        )}

        <div className="flex justify-end border-t border-border pt-4">
          <Button type="submit" disabled={updateProfile.isPending}>
            {updateProfile.isPending ? 'Saving...' : 'Save profile'}
          </Button>
        </div>
      </form>
    </div>
  );
}
