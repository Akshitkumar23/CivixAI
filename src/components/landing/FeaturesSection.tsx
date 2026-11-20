'use client';

import React from 'react';
import { Card } from '@/components/ui/card';
import {
  ShieldCheck,
  Calculator,
  FileCheck2,
  Lock,
  Languages,
  ExternalLink,
} from 'lucide-react';

const features = [
  {
    icon: <ShieldCheck className="w-6 h-6 text-emerald-400" />,
    title: 'Verified Official Rules',
    description: 'Eligibility is checked against verified rules and notifications directly from Central Ministries and State Departments.',
  },
  {
    icon: <Calculator className="w-6 h-6 text-blue-400" />,
    title: 'Clear Benefit Breakdown',
    description: 'See exact monetary grants, DBT cashflows, subsidies, loans, and interest waivers you are entitled to.',
  },
  {
    icon: <FileCheck2 className="w-6 h-6 text-amber-400" />,
    title: 'Document Checklist',
    description: 'Get an exact list of documents required for every scheme before applying so you never face unnecessary delays.',
  },
  {
    icon: <Lock className="w-6 h-6 text-indigo-400" />,
    title: '100% Private & No Login',
    description: 'Use CivixAI completely anonymously. No account creation, phone number, or OTP required to check your benefits.',
  },
  {
    icon: <Languages className="w-6 h-6 text-teal-400" />,
    title: 'Multilingual Support',
    description: 'Search and ask questions naturally in English, हिन्दी, or Hinglish with simple, human-friendly answers.',
  },
  {
    icon: <ExternalLink className="w-6 h-6 text-sky-400" />,
    title: 'Direct Official Portals',
    description: 'Direct links to official .gov.in application portals so you can submit applications safely with zero middlemen.',
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="py-20 bg-transparent relative">
      <div className="container mx-auto px-4 max-w-6xl relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-semibold">
            Civic Intelligence
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Designed for Every Citizen
          </h2>
          <p className="text-base text-slate-300">
            Everything you need to discover, understand, and apply for government support with clarity and confidence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, idx) => (
            <Card
              key={idx}
              className="bg-[#080d1a]/80 border border-white/10 p-6 rounded-2xl hover:border-blue-500/40 transition-all duration-300 shadow-xl"
            >
              <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
                {feature.icon}
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {feature.description}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
