'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api';

export interface AdminUserOut {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'FACULTY' | 'STUDENT';
  register_no?: string | null;
  is_active: boolean;
}

export interface AdminSubjectOut {
  id: string;
  code: string;
  name: string;
  semester?: string | null;
}

export interface AdminAuditOut {
  id: string;
  actor_id?: string | null;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  created_at: string;
}

export function useAdminUsers() {
  return useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => api.get<{ items: AdminUserOut[]; total: number }>('/admin/users'),
  });
}

export function useCreateAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { email: string; name: string; role: string; password?: string }) =>
      api.post<AdminUserOut>('/admin/users', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

export function useAdminSubjects() {
  return useQuery({
    queryKey: ['admin', 'subjects'],
    queryFn: () => api.get<{ items: AdminSubjectOut[]; total: number }>('/admin/subjects'),
  });
}

export function useCreateAdminSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { code: string; name: string }) =>
      api.post<AdminSubjectOut>('/admin/subjects', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'subjects'] }),
  });
}

export function useAdminAuditLog() {
  return useQuery({
    queryKey: ['admin', 'audit-log'],
    queryFn: () => api.get<{ items: AdminAuditOut[]; total: number }>('/admin/audit-log'),
  });
}
