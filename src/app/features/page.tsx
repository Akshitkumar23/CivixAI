import { Header } from '@/components/Header';
import { FeaturesSection } from '@/components/landing/FeaturesSection';
import { SchemeComparisonSection } from '@/components/landing/SchemeComparisonSection';
import { DocumentChecklistSection } from '@/components/landing/DocumentChecklistSection';
import { BeyondSchemesSection } from '@/components/landing/BeyondSchemesSection';
import { LocationIntelligenceSection } from '@/components/landing/LocationIntelligenceSection';
import { ExplainableAISection } from '@/components/landing/ExplainableAISection';
import { AccessibilitySection } from '@/components/landing/AccessibilitySection';
import { AudienceSection } from '@/components/landing/AudienceSection';
import { Footer } from '@/components/landing/Footer';
import Chatbot from '@/components/Chatbot';
import { FinalCTASection } from '@/components/landing/FinalCTASection';
import { FeaturesBannerBackground } from '@/components/canvas/FeaturesBannerBackground';
import { ClientScrollRestorer } from '@/components/ClientScrollRestorer';

export default function FeaturesPage() {
  return (
    <div className="flex flex-col min-h-screen bg-[#020205] text-slate-200">
      <ClientScrollRestorer />
      <Header />
      <main className="flex-grow">
        {/* Features Page Hero Banner */}
        <div className="relative py-20 sm:py-28 overflow-hidden bg-[#020205] border-b border-white/10 flex items-center justify-center min-h-[40vh]">
          <FeaturesBannerBackground />
          <div className="absolute inset-0 bg-gradient-to-b from-[#020205]/60 via-[#050510]/30 to-[#020205] pointer-events-none" />

          <div className="container mx-auto px-4 text-center relative z-10">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-emerald-300 text-sm font-medium mb-4 backdrop-blur-md">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              CivixAI Capabilities
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight">
              Platform <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-emerald-400">Features</span>
            </h1>
            <p className="mt-4 max-w-2xl mx-auto text-base sm:text-lg text-slate-300 font-medium">
              Explore the tools built to help you discover, verify, and access government welfare benefits with ease.
            </p>
          </div>
        </div>

        <FeaturesSection />
        <SchemeComparisonSection />
        <DocumentChecklistSection />
        <ExplainableAISection />
        <BeyondSchemesSection />
        <LocationIntelligenceSection />
        <AccessibilitySection />
        <AudienceSection />
        <FinalCTASection />
      </main>
      <Footer />
      <Chatbot />
    </div>
  );
}
