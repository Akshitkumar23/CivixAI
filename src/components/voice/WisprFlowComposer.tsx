'use client';

import React, { useState, useRef } from 'react';
import { Send, Sparkles, X, Mic, ArrowRight, Volume2, Square, Smartphone, Globe, Keyboard, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { WisprFlowGuideModal } from './WisprFlowGuideModal';
import { CivixLiveVoiceModal } from './CivixLiveVoiceModal';

interface WisprFlowComposerProps {
  id?: string;
  placeholder?: string;
  onSubmit?: (query: string) => void;
  className?: string;
  autoFocus?: boolean;
  minRows?: number;
  showChips?: boolean;
  compact?: boolean;
}

const SAMPLE_PROMPTS = [
  {
    label: '🌾 Small Farmer Subsidies',
    query: 'I am a small farmer with 2 acres of land in Uttar Pradesh. What agricultural subsidies, equipment grants, and crop insurance schemes can I apply for?',
  },
  {
    label: '🎓 Student Scholarships',
    query: 'I am an undergraduate college student from Uttar Pradesh looking for pre-matric or post-matric government fee reimbursement scholarships.',
  },
  {
    label: '👵 Senior Citizen Pension',
    query: 'What are the eligibility criteria and monthly financial assistance under the Old Age / Vridhavastha Pension Yojana?',
  },
  {
    label: '🏪 MSME & Business Loans',
    query: 'I want to establish a small retail enterprise in UP. Are there subsidized or interest-free government loans like CM-YUVA available?',
  },
];

type VoiceMode = 'wispr_dictation' | 'type';

export function WisprFlowComposer({
  id = 'civix-voice-composer',
  placeholder = 'Speak or type your requirement... (e.g. "I am a small farmer with 2 acres of land in Uttar Pradesh looking for agricultural subsidies")',
  onSubmit,
  className = '',
  autoFocus = false,
  minRows = 3,
  showChips = true,
  compact = false,
}: WisprFlowComposerProps) {
  const [text, setText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [activeMode, setActiveMode] = useState<VoiceMode>('wispr_dictation');
  const [isLiveVoiceOpen, setIsLiveVoiceOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    if (onSubmit) {
      onSubmit(trimmed);
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('civix:open-voice-chat', {
          detail: { query: trimmed },
        })
      );
    }
  };

  const handleChipClick = (query: string) => {
    setText(query);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {/* Voice Mode Selector & Actions Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1">
        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => {
              setActiveMode('wispr_dictation');
              textareaRef.current?.focus();
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all ${
              activeMode === 'wispr_dictation'
                ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
                : 'text-slate-400 hover:text-white bg-transparent'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-blue-400" />
            <span>Wispr Flow Dictation</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveMode('type');
              textareaRef.current?.focus();
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all ${
              activeMode === 'type'
                ? 'bg-white/10 text-white border border-white/20'
                : 'text-slate-400 hover:text-white bg-transparent'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>Type Instead</span>
          </button>

          <WisprFlowGuideModal />
        </div>

        {/* Separate Realtime Live Voice Launch Action */}
        <Button
          type="button"
          onClick={() => setIsLiveVoiceOpen(true)}
          className="h-7 px-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-lg shadow-sm gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-200" />
          <span>CivixAI Live Voice</span>
        </Button>
      </div>

      {/* Main Composer Box */}
      <form onSubmit={handleSubmit} className="relative">
        <div
          className={`relative rounded-2xl bg-[#080814]/90 backdrop-blur-xl border transition-all duration-200 ${
            isFocused
              ? 'border-blue-500/60 shadow-[0_0_25px_rgba(59,130,246,0.2)]'
              : 'border-white/10 hover:border-white/20'
          }`}
        >
          {/* External Dictation Status Badge */}
          {activeMode === 'wispr_dictation' && (
            <div className="px-3 py-1.5 border-b border-white/5 flex items-center justify-between text-[11px] text-slate-400 bg-white/[0.02]">
              <span className="flex items-center gap-1.5 text-blue-300">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping inline-block" />
                <span>Ready for Wispr Flow dictation: Focus box & speak via Android bubble or desktop hotkey</span>
              </span>
              <span className="text-[10px] text-slate-500">Edit text before submitting</span>
            </div>
          )}

          <label htmlFor={id} className="sr-only">
            Describe your situation or civic query
          </label>
          <textarea
            ref={textareaRef}
            id={id}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={placeholder}
            rows={minRows}
            autoFocus={autoFocus}
            className="w-full resize-none bg-transparent px-4 py-3 text-sm sm:text-base text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />

          {/* Composer Footer Actions */}
          <div className="flex items-center justify-between px-3 py-2 border-t border-white/5 bg-black/20">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              {text.length > 0 && (
                <button
                  type="button"
                  onClick={() => setText('')}
                  className="text-slate-400 hover:text-red-400 inline-flex items-center gap-1 text-xs"
                >
                  <X className="w-3.5 h-3.5" /> Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="submit"
                disabled={!text.trim()}
                className="h-8 sm:h-9 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 shadow-md disabled:opacity-40"
              >
                <span>Search Schemes</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </form>

      {/* Suggestion Chips */}
      {showChips && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 font-medium">Popular topics to explore:</span>
          {SAMPLE_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleChipClick(prompt.query)}
              className="text-xs px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-all text-left"
            >
              {prompt.label}
            </button>
          ))}
        </div>
      )}

      {/* Live Voice Modal */}
      <CivixLiveVoiceModal
        isOpen={isLiveVoiceOpen}
        onClose={() => setIsLiveVoiceOpen(false)}
        onNewMessage={(msg) => {
          if (msg.role === 'user') {
            setText(msg.text);
          }
        }}
      />
    </div>
  );
}
