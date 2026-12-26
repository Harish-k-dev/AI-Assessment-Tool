'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, API_BASE } from '@/api';
import type { SubjectOut } from '@/lib/types';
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
  student_id: string | null;
  group_id?: string | null;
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
  flag_reason?: string | null;
}

export interface FacultySubmissionDetailOut {
  id: string;
  assignment_id: string;
  student_id: string | null;
  group_id?: string | null;
  attempt_no: number;
  status: string;
  submitted_at: string;
  is_late: boolean;
  hours_late: string;
  file_path: string | null;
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
    injection_warning?: string | null;
    notes?: string | null;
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

export function useFacultySubjects() {
  return useQuery({
    queryKey: ['me', 'subjects'],
    queryFn: () => api.get<SubjectOut[]>('/me/subjects'),
  });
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
    mutationFn: (arg: { assignmentId?: string; body: Record<string, unknown> } | Record<string, unknown>) => {
      const hasWrapper =
        typeof arg === 'object' &&
        arg !== null &&
        'body' in arg &&
        typeof (arg as { body?: unknown }).body === 'object';
      const targetId = hasWrapper ? ((arg as { assignmentId?: string }).assignmentId ?? id) : id;
      const payload = hasWrapper ? (arg as { body: Record<string, unknown> }).body : arg;
      return api.put<FacultyAssignmentOut>(`/assignments/${targetId}`, payload);
    },
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments'] });
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', updated.id] });
    },
  });
}

export function useUpdateRubric(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      arg:
        | { assignmentId?: string; criteria: { name: string; max_marks: number; levels_json: unknown[] }[] }
        | { name: string; max_marks: number; levels_json: unknown[] }[]
    ) => {
      const isArray = Array.isArray(arg);
      const targetId = isArray ? id : (arg.assignmentId ?? id);
      const criteria = isArray ? arg : arg.criteria;
      return api.put(`/assignments/${targetId}/rubric`, { criteria });
    },
    onSuccess: (_data, arg) => {
      const targetId = Array.isArray(arg) ? id : (arg.assignmentId ?? id);
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', targetId] });
    },
  });
}

export function useSaveAssignment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assignmentId?: string) =>
      api.post<FacultyAssignmentOut>(`/assignments/${assignmentId ?? id}/save`),
    onSuccess: (saved) => {
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments'] });
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', saved.id] });
    },
  });
}

export function usePublishAssignment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assignmentId?: string) =>
      api.post<FacultyAssignmentOut>(`/assignments/${assignmentId ?? id}/publish`),
    onSuccess: (published) => {
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments'] });
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', published.id] });
    },
  });
}

export function useDeleteAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assignmentId: string) => api.del<void>(`/assignments/${assignmentId}`),
    onSuccess: (_data, assignmentId) => {
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments'] });
      qc.removeQueries({ queryKey: ['faculty', 'assignments', assignmentId] });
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

export function submissionFileUrl(sid: string): string {
  return `${API_BASE}/submissions/${sid}/file`;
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

export function useReEvaluateSubmission(assignmentId: string, sid: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.post<{ queued: boolean; evaluation_id: string | null; status: string; error?: string | null }>(
        `/submissions/${sid}/re-evaluate`
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['faculty', 'submissions', sid] });
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', assignmentId, 'submissions'] });
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', assignmentId] });
    },
  });
}

export interface StartEvaluationResult {
  queued: number;
  completed: number;
  failed: number;
  evaluation_ids: string[];
  errors?: { evaluation_id: string; code: string; message: string }[];
  marks: {
    submission_id: string;
    student_id: string;
    student_name: string | null;
    register_no: string | null;
    raw_total: string;
    penalty_percent: string;
    final_total: string;
  }[];
}

export function useStartEvaluation(assignmentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.post<StartEvaluationResult>(`/internal/assignments/${assignmentId}/start-evaluation`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', assignmentId, 'submissions'] });
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments', assignmentId] });
      qc.invalidateQueries({ queryKey: ['faculty', 'assignments'] });
    },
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
