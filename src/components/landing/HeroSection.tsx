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
    <section className="relative py-8 sm:py-16 lg:py-24 overflow-hidden bg-transparent">
      {/* Ambient Glow */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/10 via-transparent to-transparent opacity-50 pointer-events-none" />

      <div className="container mx-auto px-4 sm:px-6 relative z-10 max-w-6xl">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div className="text-center lg:text-left space-y-5 sm:space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-semibold">
              <span>🎙️</span> Voice-first scheme discovery
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight">
              Speak your way to Government Schemes & Benefits{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400">
                Tailored to You
              </span>
            </h1>

            <p className="max-w-xl mx-auto lg:mx-0 text-base sm:text-lg text-slate-300 leading-relaxed">
              Describe your situation in Hindi, Hinglish, or English to find relevant government benefits.
            </p>

            <p className="-mt-2 text-xs text-slate-400">
              Demo build — not an official government service.
            </p>

            {/* Voice & Text Discovery Composer */}
            <div className="pt-1">
              <WisprFlowComposer />
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2 sm:gap-3 justify-center lg:justify-start items-stretch sm:items-center">
              <Button
                size="sm"
                variant="outline"
                className="h-10 w-full sm:w-auto px-4 text-xs sm:text-sm bg-white/5 border-white/10 text-slate-200 hover:text-white hover:bg-white/10 rounded-xl font-medium"
                asChild
              >
                <Link href="/check-eligibility">
                  Use form instead
                  <ArrowRight className="ml-1.5 w-3.5 h-3.5" />
                </Link>
              </Button>

              <Button
                size="sm"
                variant="ghost"
                className="h-10 w-full sm:w-auto px-4 text-xs sm:text-sm text-slate-300 hover:text-blue-400 rounded-xl hover:bg-white/5"
                asChild
              >
                <Link href="/programmes">
                  Browse schemes
                </Link>
              </Button>
            </div>
          </div>

          <div className="relative hidden lg:flex justify-center w-full perspective-1000">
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
