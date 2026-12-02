'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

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
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-semibold">
              <span>🎙️</span> Wispr Flow-first civic discovery
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight">
              Speak your way to Government Schemes & Benefits{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400">
                Tailored to You
              </span>
            </h1>

            <p className="max-w-xl mx-auto lg:mx-0 text-base sm:text-lg text-slate-300 leading-relaxed">
              Start with Wispr Flow: describe your situation naturally in Hindi, Hinglish, or English. CivixAI turns your words into a clear benefits journey.
            </p>

            <p className="inline-flex items-center gap-2 -mt-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300/90 text-xs sm:text-sm font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
              Demo build — this is a working demo for demonstration purposes, not an official government service.
            </p>

            {/* Voice & Text Discovery Composer */}
            <div className="pt-1">
              <WisprFlowComposer />
            </div>

            <div className="pt-2 flex flex-wrap gap-3 justify-center lg:justify-start items-center">
              <Button
                size="sm"
                variant="outline"
                className="h-10 px-4 text-xs sm:text-sm bg-white/5 border-white/10 text-slate-200 hover:text-white hover:bg-white/10 rounded-xl font-medium"
                asChild
              >
                <Link href="/check-eligibility">
                  📋 I prefer a form
                  <ArrowRight className="ml-1.5 w-3.5 h-3.5" />
                </Link>
              </Button>

              <Button
                size="sm"
                variant="ghost"
                className="h-10 px-4 text-xs sm:text-sm text-slate-300 hover:text-blue-400 rounded-xl hover:bg-white/5"
                asChild
              >
                <Link href="/programmes">
                  📂 Browse Welfare Schemes
                </Link>
              </Button>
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
