'use client';

import React, { useState, useRef } from 'react';
import { ArrowRight, X, Mic, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { extractLivePreviewPills } from '@/lib/voice-preview';

import { WisprFlowGuideModal } from './WisprFlowGuideModal';

export type VoiceInputRoute = 'wispr-flow' | 'browser-mic' | 'keyboard';

interface WisprFlowComposerProps {
  id?: string;
  placeholder?: string;
  onSubmit?: (query: string, inputRoute?: VoiceInputRoute) => void;
  className?: string;
  autoFocus?: boolean;
  minRows?: number;
}

export function WisprFlowComposer({
  id = 'civix-voice-composer',
  placeholder = 'Start with Flow, then describe your situation (for example: I am a farmer in Bijnor with 2 acres of land)…',
  onSubmit,
  className = '',
  autoFocus = false,
  minRows = 3,
}: WisprFlowComposerProps) {
  const [text, setText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [inputRoute, setInputRoute] = useState<VoiceInputRoute>('wispr-flow');
  const [flowSessionStarted, setFlowSessionStarted] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const previewPills = extractLivePreviewPills(text);

  const focusComposer = () => {
    const composer = textareaRef.current;
    if (!composer) return;
    composer.focus({ preventScroll: true });
    const cursor = composer.value.length;
    composer.setSelectionRange(cursor, cursor);
    composer.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setIsFocused(true);
  };

  const startWithFlow = () => {
    setInputRoute('wispr-flow');
    setFlowSessionStarted(true);
    focusComposer();
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    if (onSubmit) {
      onSubmit(trimmed, inputRoute);
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('civix:open-voice-chat', {
          detail: { query: trimmed, inputRoute },
        })
      );
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {/* Primary voice input */}
      <div className="flex flex-wrap items-center gap-1 mb-2 px-1">
        <button
          type="button"
          onMouseDown={(event) => {
            event.preventDefault();
            startWithFlow();
          }}
          onClick={startWithFlow}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
        >
          {flowSessionStarted ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          {flowSessionStarted ? 'Flow field ready' : 'Use Wispr Flow'}
        </button>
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
            placeholder={flowSessionStarted ? 'Flow will type your spoken request here…' : placeholder}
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

    </div>
  );
}
