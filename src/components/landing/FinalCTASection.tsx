'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

export function FinalCTASection() {
  return (
    <section className="relative py-20 bg-transparent border-t border-white/10">
      <div className="container mx-auto px-4 max-w-4xl text-center relative z-10">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight mb-4">
          Find Government Schemes You Qualify For
        </h2>
        <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto mb-8">
          Check your eligibility in under 2 minutes. Free to use, no account creation or login required.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button
            size="lg"
            className="h-13 px-8 text-base bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold shadow-xl shadow-blue-600/30 transition-all"
            asChild
          >
            <Link href="/check-eligibility">
              Check Your Eligibility Now
              <ArrowRight className="h-5 w-5 ml-2" />
            </Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="h-13 px-8 text-base bg-white/5 border-white/10 hover:bg-white/10 text-white rounded-xl font-semibold transition-all"
            asChild
          >
            <Link href="/programmes">
              Browse All Schemes
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
