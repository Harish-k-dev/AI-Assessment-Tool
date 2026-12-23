import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  FileCheck2,
  FileText,
  LayoutDashboard,
  PlusCircle,
  Shield,
  User,
  Users,
} from 'lucide-react';
import type { UserRole } from '@/lib/types';

export interface SidebarNavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  isActive: (pathname: string, params: URLSearchParams) => boolean;
}

export function roleHomeHref(role: UserRole): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'FACULTY') return '/faculty';
  return '/student';
}

export function roleLabel(role: UserRole): string {
  if (role === 'ADMIN') return 'Admin';
  if (role === 'FACULTY') return 'Faculty';
  return 'Student';
}

export function roleProfileHref(role: UserRole): string | null {
  if (role === 'FACULTY') return '/faculty/profile';
  if (role === 'STUDENT') return '/student/profile';
  return null;
}

const ADMIN_NAV: SidebarNavItem[] = [
  {
    id: 'admin-dashboard',
    label: 'Dashboard',
    href: '/admin',
    icon: LayoutDashboard,
    isActive: (p, q) => p === '/admin' && q.get('view') !== 'users',
  },
  {
    id: 'admin-users',
    label: 'Users',
    href: '/admin?view=users',
    icon: Users,
    isActive: (p, q) => p === '/admin' && q.get('view') === 'users',
  },
  {
    id: 'admin-subjects',
    label: 'Subjects',
    href: '/admin/subjects',
    icon: BookOpen,
    isActive: (p) => p.startsWith('/admin/subjects'),
  },
  {
    id: 'admin-audit-log',
    label: 'Audit log',
    href: '/admin/audit-log',
    icon: Shield,
    isActive: (p) => p.startsWith('/admin/audit-log'),
  },
];

const FACULTY_NAV: SidebarNavItem[] = [
  {
    id: 'faculty-dashboard',
    label: 'Dashboard',
    href: '/faculty',
    icon: LayoutDashboard,
    isActive: (p, q) => p === '/faculty' && q.get('status') === null,
  },
  {
    id: 'faculty-assignments',
    label: 'Assignments',
    href: '/faculty?status=ALL',
    icon: FileText,
    isActive: (p, q) =>
      (p === '/faculty' && q.get('status') !== null) ||
      (p.startsWith('/faculty/assignments/') && p !== '/faculty/assignments/new'),
  },
  {
    id: 'faculty-create',
    label: 'Create assignment',
    href: '/faculty/assignments/new',
    icon: PlusCircle,
    isActive: (p) => p === '/faculty/assignments/new',
  },
  {
    id: 'faculty-profile',
    label: 'My profile',
    href: '/faculty/profile',
    icon: User,
    isActive: (p) => p.startsWith('/faculty/profile'),
  },
];

const STUDENT_NAV: SidebarNavItem[] = [
  {
    id: 'student-dashboard',
    label: 'Dashboard',
    href: '/student',
    icon: LayoutDashboard,
    isActive: (p, q) => p === '/student' && (!q.get('view') || q.get('view') === 'all'),
  },
  {
    id: 'student-assignments',
    label: 'My assignments',
    href: '/student?view=active',
    icon: BookOpen,
    isActive: (p, q) =>
      (p === '/student' && q.get('view') === 'active') ||
      p.startsWith('/student/subjects/') ||
      (p.startsWith('/student/assignments/') && !p.endsWith('/result')),
  },
  {
    id: 'student-submissions',
    label: 'My submissions',
    href: '/student?view=completed',
    icon: FileCheck2,
    isActive: (p, q) =>
      (p === '/student' && q.get('view') === 'completed') ||
      (p.startsWith('/student/assignments/') && p.endsWith('/result')),
  },
  {
    id: 'student-profile',
    label: 'My profile',
    href: '/student/profile',
    icon: User,
    isActive: (p) => p.startsWith('/student/profile'),
  },
];

export function getSidebarNavItems(role: UserRole): SidebarNavItem[] {
  if (role === 'ADMIN') return ADMIN_NAV;
  if (role === 'FACULTY') return FACULTY_NAV;
  return STUDENT_NAV;
}
