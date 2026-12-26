import { ComparisonSection } from '@/components/landing/ComparisonSection';
import { DevelopedBySection } from '@/components/landing/DevelopedBySection';
import { FeaturesSection } from '@/components/landing/FeaturesSection';
import { HeroLedger } from '@/components/landing/HeroLedger';
import { HowItWorksSection } from '@/components/landing/HowItWorksSection';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { SupportSection } from '@/components/landing/SupportSection';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      <LandingHeader />
      <main className="flex-1">
        <HeroLedger />
        <FeaturesSection />
        <ComparisonSection />
        <HowItWorksSection />
        <SupportSection />
        <DevelopedBySection />
      </main>
      <LandingFooter />
    </div>
  );
}
