'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { ArrowRight, PlayCircle, ShieldCheck } from 'lucide-react';
import Magnetic from '../Magnetic';
import { WisprFlowComposer } from '@/components/voice/WisprFlowComposer';

export function HeroSection() {
  const heroImage = {
    id: 'landing-hero',
    description: 'Civic services assistant helping citizens find government welfare schemes.',
    imageUrl: '/images/hero-image.png',
    imageHint: 'empowered individual rural technology',
  };

  return (
    <section className="relative py-16 sm:py-24 overflow-hidden min-h-[80vh] flex items-center bg-transparent">
      {/* Ambient Glow */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/10 via-transparent to-transparent opacity-50 pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10 max-w-6xl">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="text-center lg:text-left space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-semibold">
              <span>🏛️</span> Voice-First Civic Benefits Discovery • Central & Uttar Pradesh
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight">
              सरकारी मदद ढूंढना{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400">
                अब आसान है।
              </span>
            </h1>

            <p className="max-w-xl mx-auto lg:mx-0 text-base sm:text-lg text-slate-300 leading-relaxed">
              अपनी ज़रूरत बताइए। CivixAI आपको प्रासंगिक योजना, पात्रता (eligibility) और अगला कदम समझने में मदद करेगा।
            </p>

            {/* Voice-First Wispr Flow Discovery Composer */}
            <div className="pt-1">
              <WisprFlowComposer />
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start items-center">
              <span className="text-xs text-slate-400 font-medium">या चरण-दर-चरण फॉर्म भरें:</span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 px-4 text-xs bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg font-medium"
                  asChild
                >
                  <Link href="/check-eligibility">
                    Eligibility Questionnaire
                    <ArrowRight className="ml-1.5 w-3.5 h-3.5" />
                  </Link>
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  className="h-9 px-3 text-xs text-slate-400 hover:text-blue-400 rounded-lg"
                  asChild
                >
                  <Link href="/programmes">
                    Browse All 139 Verified Schemes
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          <div className="relative flex justify-center w-full mt-8 lg:mt-0 perspective-1000">
            {heroImage && (
              <div className="relative group w-full max-w-lg">
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-[2rem] blur-2xl opacity-25 group-hover:opacity-40 transition duration-700 pointer-events-none" />

                <div className="relative p-2 rounded-[2rem] bg-white/5 backdrop-blur-2xl border border-white/20 shadow-2xl overflow-hidden">
                  <Image
                    src={heroImage.imageUrl}
                    alt={heroImage.description}
                    width={800}
                    height={600}
                    className="rounded-[1.5rem] object-cover w-full h-auto brightness-95 transition-all duration-700"
                    unoptimized
                    priority
                  />
                  <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/20 pointer-events-none rounded-[1.5rem]" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
