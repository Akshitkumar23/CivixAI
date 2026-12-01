'use client';

import React, { useState, useRef } from 'react';
import { ArrowRight, X, Mic, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { extractLivePreviewPills, useSpeechDictation } from '@/lib/voice-preview';

import { WisprFlowGuideModal } from './WisprFlowGuideModal';

interface WisprFlowComposerProps {
  id?: string;
  placeholder?: string;
  onSubmit?: (query: string) => void;
  className?: string;
  autoFocus?: boolean;
  minRows?: number;
}

const WAVEFORM_BARS = [
  { height: 'h-1.5', delay: '0ms' },
  { height: 'h-3', delay: '150ms' },
  { height: 'h-3.5', delay: '300ms' },
  { height: 'h-2.5', delay: '450ms' },
  { height: 'h-2', delay: '600ms' },
] as const;

export function WisprFlowComposer({
  id = 'civix-voice-composer',
  placeholder = 'Speak with Wispr Flow or type here (e.g. I am a farmer in Bijnor with 2 acres of land)...',
  onSubmit,
  className = '',
  autoFocus = false,
  minRows = 3,
}: WisprFlowComposerProps) {
  const [text, setText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [micLang, setMicLang] = useState<'en-IN' | 'hi-IN'>('en-IN');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    isListening,
    micError,
    clearMicError,
    toggleListening,
    stopListening,
  } = useSpeechDictation({
    lang: micLang,
    value: text,
    onChange: setText,
    enableShortcut: true,
  });

  const previewPills = extractLivePreviewPills(text);

  const handleMicLangChange = (nextLang: 'en-IN' | 'hi-IN') => {
    if (nextLang === micLang) return;
    if (isListening) {
      stopListening();
    }
    setMicLang(nextLang);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isListening) {
      stopListening();
    }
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

  const handleStopAndSearch = () => {
    stopListening();
    if (text.trim()) {
      handleSubmit();
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {/* Header Info */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-600/10 border border-blue-500/20 text-blue-300 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Wispr Flow Ready</span>
          </span>

          <div
            role="group"
            aria-label="Microphone dictation language"
            className="inline-flex items-center rounded-lg bg-white/5 p-0.5 border border-white/10"
          >
            <button
              type="button"
              onClick={() => handleMicLangChange('en-IN')}
              aria-pressed={micLang === 'en-IN'}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all ${
                micLang === 'en-IN'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Dictate in English (India)"
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleMicLangChange('hi-IN')}
              aria-pressed={micLang === 'hi-IN'}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all ${
                micLang === 'hi-IN'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Dictate in Hindi (India)"
            >
              HI
            </button>
          </div>
        </div>

        <WisprFlowGuideModal />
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

          {/* Live Entity Preview Pills */}
          {previewPills.length > 0 && (
            <div
              aria-label="Live detected query preview"
              className="flex flex-wrap items-center gap-1.5 px-3 pb-2.5 pt-0.5"
            >
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-medium mr-0.5">
                Detected:
              </span>
              {previewPills.map((pill) => (
                <span
                  key={`${pill.icon}-${pill.label}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-400/20 text-[11px] font-medium text-blue-200"
                >
                  <span aria-hidden="true">{pill.icon}</span>
                  <span>{pill.label}</span>
                </span>
              ))}
            </div>
          )}

          {/* Composer Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-t border-white/5 bg-black/20 rounded-b-2xl">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
              {isListening && (
                <div
                  className="inline-flex items-center gap-2 px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/25 text-red-200"
                  aria-live="polite"
                >
                  <span className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
                    {WAVEFORM_BARS.map((bar, idx) => (
                      <span
                        key={idx}
                        className={`w-0.5 rounded-full bg-red-400 animate-pulse ${bar.height}`}
                        style={{ animationDelay: bar.delay, animationDuration: '900ms' }}
                      />
                    ))}
                  </span>
                  <span className="text-[11px] font-medium">
                    Listening ({micLang === 'hi-IN' ? 'HI' : 'EN'})
                  </span>
                </div>
              )}

              {text.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (isListening) stopListening();
                    setText('');
                  }}
                  className="text-slate-400 hover:text-red-400 inline-flex items-center gap-1 text-xs"
                >
                  <X className="w-3.5 h-3.5" /> Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleListening}
                className={`h-8 sm:h-9 px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all shadow-sm ${
                  isListening
                    ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse shadow-red-500/30'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/20 hover:scale-105 active:scale-95'
                }`}
                title={
                  isListening
                    ? 'Stop Listening (Alt+M)'
                    : `Click to Speak with Microphone (${micLang === 'hi-IN' ? 'HI' : 'EN'}, Alt+M)`
                }
              >
                <Mic className={`w-3.5 h-3.5 ${isListening ? 'animate-bounce text-white' : 'text-blue-100'}`} />
                <span>{isListening ? 'Listening...' : '🎙️ Speak'}</span>
              </button>

              {isListening ? (
                <Button
                  type="button"
                  onClick={handleStopAndSearch}
                  className="h-8 sm:h-9 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 shadow-md"
                >
                  <span>Stop &amp; Search</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={!text.trim()}
                  className="h-8 sm:h-9 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 shadow-md disabled:opacity-40"
                >
                  <span>Search Schemes</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </form>

      {micError && (
        <div
          role="status"
          aria-live="polite"
          className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2 text-xs text-amber-200"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="leading-snug">{micError}</span>
          </div>
          <button
            type="button"
            onClick={clearMicError}
            aria-label="Dismiss microphone notice"
            className="p-1 rounded-md text-amber-300/80 hover:text-white hover:bg-amber-500/20 transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
