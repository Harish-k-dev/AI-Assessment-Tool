import type { AssignmentStatus, SubmissionStatus } from '@/status';

export type { AssignmentStatus, SubmissionStatus };

export type UserRole = 'ADMIN' | 'FACULTY' | 'STUDENT';
export type AssignmentType = 'WRITTEN' | 'REPORT' | 'GFORM';

/**
 * FastAPI/Pydantic v2 serializes Python Decimal values as strings in JSON responses.
 */
export type DecimalString = string | number;

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}

// --- Auth (backend/app/schemas/auth.py) ---

export interface UserOut {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  register_no: string | null;
  roll_no?: string | null;
  date_of_birth?: string | null;
  semester?: number | null;
  department?: string | null;
  section?: string | null;
  phone?: string | null;
  designation?: string | null;
  is_active: boolean;
}

export interface ProfileUpdateRequest {
  name?: string;
  register_no?: string | null;
  roll_no?: string | null;
  date_of_birth?: string | null;
  semester?: number | null;
  department?: string | null;
  section?: string | null;
  phone?: string | null;
  designation?: string | null;
}

export interface GoogleAuthRequest {
  id_token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LogoutResponse {
  ok: boolean;
}

// --- Subjects (backend/app/schemas/admin.py) ---

export interface SubjectOut {
  id: string;
  code: string;
  name: string;
  department: string | null;
}

// --- Student Assignments & Submissions (backend/app/schemas/submissions.py) ---

export interface StudentAssignmentOut {
  id: string;
  subject_id: string;
  type: AssignmentType;
  title: string;
  instructions: string | null;
  max_marks: DecimalString;
  deadline: string | null;
  status: AssignmentStatus;
  is_group: boolean;
  max_group_size: number | null;
  late_penalty_per_day: DecimalString;
  late_penalty_cap: DecimalString;
  hard_cutoff_days: number | null;
}

export interface SubmissionOut {
  id: string;
  assignment_id: string;
  student_id: string | null;
  group_id: string | null;
  attempt_no: number;
  is_latest: boolean;
  status: SubmissionStatus;
  submitted_at: string;
  is_late: boolean;
  hours_late: DecimalString;
  file_path: string | null;
}

export interface PenaltyPreview {
  is_late: boolean;
  hours_late: DecimalString;
  penalty_percent: DecimalString;
  accepts_submission: boolean;
  closure_reason?: string | null;
}

export interface StudentAssignmentViewOut {
  assignment: StudentAssignmentOut;
  attempts: SubmissionOut[];
  penalty_preview: PenaltyPreview;
}

// --- Groups (backend/app/schemas/groups.py) ---

export interface GroupCreate {
  name: string;
}

export interface GroupMemberAdd {
  email: string;
}

export interface GroupMemberOut {
  group_id: string;
  student_id: string;
  assignment_id: string;
}

export interface GroupOut {
  id: string;
  assignment_id: string;
  name: string;
  created_by: string;
  created_at: string;
  members: GroupMemberOut[];
}

// --- Student Results (backend/app/schemas/review.py) ---

export interface StudentResultCriterion {
  name: string;
  awarded: DecimalString;
  max: DecimalString;
  reason: string;
  ai_assisted: boolean | null;
}

export interface LatePenaltyOut {
  percent: DecimalString;
  reason: string;
}

export interface StudentResultOut {
  total: DecimalString;
  max: DecimalString;
  late_penalty: LatePenaltyOut;
  criteria: StudentResultCriterion[];
  remarks: string | null;
}
