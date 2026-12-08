import type { AssignmentStatus } from '@/status';

export interface DemoAssignment {
  id: string;
  subjectCode: string;
  subjectName: string;
  title: string;
  type: 'pdf_report' | 'google_form' | 'presentation';
  status: AssignmentStatus;
  dueAt: string;
  maxMarks: number;
  submittedCount: number;
  totalStudents: number;
  reviewedCount: number;
}

export const DEMO_ASSIGNMENTS: DemoAssignment[] = [
  {
    id: 'asg-1',
    subjectCode: '22CS510',
    subjectName: 'Database Management Systems',
    title: 'ER Modeling & Normalization Case Study',
    type: 'pdf_report',
    status: 'EVALUATING',
    dueAt: new Date(Date.now() + 36 * 3600 * 1000).toISOString(),
    maxMarks: 25,
    submittedCount: 44,
    totalStudents: 50,
    reviewedCount: 18,
  },
  {
    id: 'asg-2',
    subjectCode: '22CS520',
    subjectName: 'Operating Systems',
    title: 'CPU Scheduling & Deadlock Analysis',
    type: 'pdf_report',
    status: 'PUBLISHED',
    dueAt: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(),
    maxMarks: 20,
    submittedCount: 29,
    totalStudents: 50,
    reviewedCount: 0,
  },
  {
    id: 'asg-3',
    subjectCode: '22CS510',
    subjectName: 'Database Management Systems',
    title: 'Transaction Concurrency Quiz',
    type: 'google_form',
    status: 'MARKS_RELEASED',
    dueAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
    maxMarks: 15,
    submittedCount: 50,
    totalStudents: 50,
    reviewedCount: 50,
  },
  {
    id: 'asg-4',
    subjectCode: '22CS520',
    subjectName: 'Operating Systems',
    title: 'Virtual Memory Page Replacement Report',
    type: 'pdf_report',
    status: 'DRAFT',
    dueAt: new Date(Date.now() + 10 * 24 * 3600 * 1000).toISOString(),
    maxMarks: 25,
    submittedCount: 0,
    totalStudents: 50,
    reviewedCount: 0,
  },
];
