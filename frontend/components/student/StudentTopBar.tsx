'use client';

import { PortalNavbar, type PortalNavItem } from '@/components/layout/PortalNavbar';
import type { SubjectOut, UserOut } from '@/lib/types';

interface StudentTopBarProps {
  user: UserOut;
  subjects: SubjectOut[];
}

export function StudentTopBar({ user, subjects }: StudentTopBarProps) {
  const navItems: PortalNavItem[] = [
    { label: 'Dashboard', href: '/student' },
    ...subjects.map((subj) => ({
      label: subj.code,
      mobileLabel: `${subj.code} — ${subj.name}`,
      href: `/student/subjects/${subj.id}`,
      title: subj.name,
    })),
    { label: 'Profile', href: '/student/profile' },
  ];

  return (
    <PortalNavbar
      portalLabel="Student Portal"
      homeHref="/student"
      profileHref="/student/profile"
      navItems={navItems}
      navAriaLabel="Subject navigation"
      user={user}
    />
  );
}
