'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { ArrowRight, PlayCircle } from 'lucide-react';
import Magnetic from '../Magnetic';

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
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight">
              Find Government Schemes{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400">
                You Qualify For
              </span>
            </h1>

            <p className="max-w-xl mx-auto lg:mx-0 text-base sm:text-lg text-slate-300 leading-relaxed">
              Answer a few simple questions. CivixAI checks your information against verified official government rules to find your eligible benefits, subsidies, and loans.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Magnetic>
                <Button
                  className="h-13 px-8 text-base bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition-all font-semibold rounded-xl"
                  asChild
                >
                  <Link href="/check-eligibility">
                    Check Eligibility
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Link>
                </Button>
              </Magnetic>

              <Magnetic>
                <Button
                  className="h-13 px-8 text-base bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white backdrop-blur-md rounded-xl font-semibold"
                  variant="outline"
                  asChild
                >
                  <Link href="/programmes">
                    <PlayCircle className="mr-2 w-5 h-5 text-blue-400" />
                    Browse All Schemes
                  </Link>
                </Button>
              </Magnetic>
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
