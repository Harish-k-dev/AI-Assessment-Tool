import Link from 'next/link';
import { GraduationCap } from 'lucide-react';

export function LandingFooter() {
  return (
    <footer className="border-t-2 border-accent bg-primary text-primary-fg">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 border-b border-primary-fg/20 pb-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-accent text-accent-fg">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-heading text-sm font-semibold text-primary-fg">
                TCE AI Assessment Tool
              </p>
              <p className="text-xs text-primary-fg/80">
                Thiagarajar College of Engineering • Madurai
              </p>
            </div>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <a href="#features" className="text-primary-fg/85 hover:text-accent">
              Features
            </a>
            <a href="#comparison" className="text-primary-fg/85 hover:text-accent">
              Comparisons
            </a>
            <a href="#how-it-works" className="text-primary-fg/85 hover:text-accent">
              How it works
            </a>
            <a href="#support" className="text-primary-fg/85 hover:text-accent">
              Support
            </a>
            <a href="#developed-by" className="text-primary-fg/85 hover:text-accent">
              Developed by
            </a>
            <Link href="/login" className="font-semibold text-accent hover:underline">
              Sign in
            </Link>
          </nav>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-primary-fg/80">
          <span>Access restricted to verified @tce.edu and @student.tce.edu accounts.</span>
          <a href="mailto:admin@tce.edu" className="hover:text-accent">
            Support desk: admin@tce.edu
          </a>
        </div>
      </div>
    </footer>
  );
}
