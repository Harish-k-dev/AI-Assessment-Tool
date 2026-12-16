'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api';
import type { AssignmentStatus } from '@/status';

export interface FacultyAssignmentOut {
  id: string;
  subject_id: string;
  created_by: string;
  type: 'WRITTEN' | 'REPORT' | 'GFORM' | 'CODING';
  title: string;
  instructions: string | null;
  core_idea: string | null;
  max_marks: string;
  deadline: string | null;
  status: AssignmentStatus;
  is_group: boolean;
  max_group_size: number | null;
  late_penalty_per_day: string;
  late_penalty_cap: string;
  hard_cutoff_days: number | null;
  show_ai_label: boolean;
  rubric_version: number;
  created_at: string;
  updated_at: string;
}

export interface RubricCriterionOut {
  id: string;
  position: number;
  name: string;
  description: string | null;
  max_marks: string;
  levels_json: unknown[];
}

export interface FacultyAssignmentDetailOut extends FacultyAssignmentOut {
  criteria: RubricCriterionOut[];
}

export interface FacultySubmissionListItem {
  id: string;
  student_id: string;
  student_name?: string | null;
  register_no?: string | null;
  attempt_no: number;
  status: string;
  submitted_at: string;
  is_late: boolean;
  hours_late: string;
  ai_total?: string | null;
  final_total?: string | null;
  flagged_count?: number;
}

export interface CriterionScoreOut {
  id: string;
  criterion_id: string;
  criterion_name: string;
  max_marks: string;
  ai_marks: string;
  final_marks: string;
  reason: string;
  evidence: string | null;
  confidence: string;
  flagged: boolean;
}

export interface FacultySubmissionDetailOut {
  id: string;
  assignment_id: string;
  student_id: string;
  attempt_no: number;
  status: string;
  submitted_at: string;
  is_late: boolean;
  hours_late: string;
  extracted_text: string | null;
  extraction_quality: string | null;
  evaluation: {
    id: string;
    status: string;
    provider: string;
    model: string;
    total_ai_marks: string | null;
    overall_confidence: string | null;
    error: string | null;
    scores: CriterionScoreOut[];
  } | null;
  marks: {
    id: string;
    raw_total: string;
    penalty_percent: string;
    final_total: string;
    released_at: string | null;
  }[];
}

export function useFacultyAssignments() {
  return useQuery({
    queryKey: ['faculty', 'assignments'],
    queryFn: () => api.get<{ items: FacultyAssignmentOut[]; total: number }>('/assignments'),
  });
}

export function useFacultyAssignment(id: string) {
  return useQuery({
    queryKey: ['faculty', 'assignments', id],
    queryFn: () => api.get<FacultyAssignmentDetailOut>(`/assignments/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post<FacultyAssignmentOut>('/assignments', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['faculty', 'assignments'] }),
  });
}

export function useUpdateAssignment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.put<FacultyAssignmentOut>(`/assignments/${id}`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments'] });
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', id] });
    },
  });
}

export function useUpdateRubric(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (criteria: { name: string; max_marks: number; levels_json: unknown[] }[]) =>
      api.put(`/assignments/${id}/rubric`, { criteria }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['faculty', 'assignments', id] }),
  });
}

export function useSaveAssignment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<FacultyAssignmentOut>(`/assignments/${id}/save`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments'] });
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', id] });
    },
  });
}

export function usePublishAssignment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<FacultyAssignmentOut>(`/assignments/${id}/publish`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments'] });
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', id] });
    },
  });
}

export function useAssignmentSubmissions(id: string) {
  return useQuery({
    queryKey: ['faculty', 'assignments', id, 'submissions'],
    queryFn: () => api.get<FacultySubmissionListItem[]>(`/assignments/${id}/submissions`),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      const list = query.state.data;
      return list?.some((s) => s.status === 'EVALUATING') ? 3000 : false;
    },
  });
}

export function useSubmissionDetail(sid: string) {
  return useQuery({
    queryKey: ['faculty', 'submissions', sid],
    queryFn: () => api.get<FacultySubmissionDetailOut>(`/submissions/${sid}`),
    enabled: Boolean(sid),
  });
}

export function usePatchCriterionScore(sid: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ scoreId, final_marks }: { scoreId: string; final_marks: number }) =>
      api.patch(`/criterion-scores/${scoreId}`, { final_marks }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['faculty', 'submissions', sid] }),
  });
}

export function useApproveSubmission(assignmentId: string, sid: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`/submissions/${sid}/approve`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['faculty', 'submissions', sid] });
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', assignmentId, 'submissions'] });
    },
  });
}

export function useBulkApprove(assignmentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`/assignments/${assignmentId}/approve-unflagged`),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', assignmentId, 'submissions'] }),
  });
}

export function useStartEvaluation(assignmentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`/internal/assignments/${assignmentId}/start-evaluation`),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', assignmentId, 'submissions'] }),
  });
}

export function useReleaseSummary(assignmentId: string) {
  return useQuery({
    queryKey: ['faculty', 'assignments', assignmentId, 'release-summary'],
    queryFn: () =>
      api.get<{ total_submissions: number; approved_count: number; unreviewed_count: number }>(
        `/assignments/${assignmentId}/release-summary`
      ),
    enabled: Boolean(assignmentId),
  });
}

export function useReleaseMarks(assignmentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`/assignments/${assignmentId}/release`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments'] });
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', assignmentId] });
    },
  });
}
