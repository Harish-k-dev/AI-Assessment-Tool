'use client';

import Link from 'next/link';
import { AssignmentWizard } from '@/components/faculty/AssignmentWizard';

export default function NewAssignmentPage() {
  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-fg">
        <Link href="/faculty" className="hover:text-fg">
          Assignments
        </Link>
        <span className="mx-2">/</span>
        <span className="text-fg">New assignment</span>
      </nav>
      <div>
        <h1 className="font-heading text-2xl font-semibold text-fg">Create assignment</h1>
        <p className="mt-1 text-sm text-muted-fg">
          Configure submission settings, core idea, and grading rubric.
        </p>
      </div>
      <AssignmentWizard mode="create" />
    </div>
  );
}
