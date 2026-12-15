'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api';
import type {
  GroupCreate,
  GroupMemberAdd,
  GroupMemberOut,
  GroupOut,
  StudentAssignmentOut,
  StudentAssignmentViewOut,
  StudentResultOut,
  SubjectOut,
  SubmissionOut,
} from '@/lib/types';

export function useMySubjects(enabled = true) {
  return useQuery({
    queryKey: ['me', 'subjects'],
    queryFn: () => api.get<SubjectOut[]>('/me/subjects'),
    enabled,
  });
}

export function useSubjectAssignments(subjectId: string, enabled = true) {
  return useQuery({
    queryKey: ['assignments', subjectId],
    queryFn: () => api.get<StudentAssignmentOut[]>(`/subjects/${subjectId}/assignments`),
    enabled: Boolean(subjectId) && enabled,
  });
}

export function useStudentAssignmentView(assignmentId: string, enabled = true) {
  return useQuery({
    queryKey: ['student-view', assignmentId],
    queryFn: () => api.get<StudentAssignmentViewOut>(`/assignments/${assignmentId}/student-view`),
    enabled: Boolean(assignmentId) && enabled,
  });
}

export function useMySubmissions(assignmentId: string, enabled = true) {
  return useQuery({
    queryKey: ['my-submissions', assignmentId],
    queryFn: () => api.get<SubmissionOut[]>(`/assignments/${assignmentId}/my-submissions`),
    enabled: Boolean(assignmentId) && enabled,
  });
}

export function useSubmitAssignment(assignmentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return api.upload<SubmissionOut>(`/assignments/${assignmentId}/submissions`, form);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-submissions', assignmentId] });
      qc.invalidateQueries({ queryKey: ['student-view', assignmentId] });
    },
  });
}

export function useCreateGroup(assignmentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: GroupCreate) => api.post<GroupOut>(`/assignments/${assignmentId}/groups`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['student-view', assignmentId] });
    },
  });
}

export function useAddGroupMember(assignmentId: string, groupId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: GroupMemberAdd) =>
      api.post<GroupMemberOut>(`/groups/${groupId}/members`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['student-view', assignmentId] });
    },
  });
}

export function useRemoveGroupMember(assignmentId: string, groupId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (studentId: string) => api.del<void>(`/groups/${groupId}/members/${studentId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['student-view', assignmentId] });
    },
  });
}

export function useStudentResult(assignmentId: string, enabled = true) {
  return useQuery({
    queryKey: ['result', assignmentId],
    queryFn: () => api.get<StudentResultOut>(`/me/assignments/${assignmentId}/result`),
    enabled: Boolean(assignmentId) && enabled,
  });
}
