'use client';

import React, { useState, useRef } from 'react';
import { Send, Sparkles, X, Mic, ArrowRight, CornerDownLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { WisprFlowGuideModal } from './WisprFlowGuideModal';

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
    label: '🌾 किसान (Bijnor, UP)',
    query: 'मैं बिजनौर का छोटा किसान हूं, फसल सहायता और खाद सब्सिडी की योजनाएं बताएं',
  },
  {
    label: '🎓 छात्रवृत्ति (Scholarship)',
    query: 'I am a college student from UP looking for fee scholarship and laptop schemes',
  },
  {
    label: '👵 वरिष्ठ नागरिक (Pension)',
    query: 'मेरी उम्र 62 वर्ष है, बुजुर्ग पेंशन और स्वास्थ्य सुरक्षा योजनाएं बताएं',
  },
  {
    label: '🏪 छोटा व्यापारी (Vendor)',
    query: 'रेहड़ी पटरी और छोटे दुकानदार के लिए सरकारी लोन योजनाएं बताएं',
  },
];

export function WisprFlowComposer({
  id = 'civix-voice-composer',
  placeholder = 'Wispr Flow बबल पर टैप करके बोलें या टाइप करें... (उदा: "मैं बिजनौर का छोटा किसान हूं, फसल सहायता बताएं")',
  onSubmit,
  className = '',
  autoFocus = false,
  minRows = 3,
  showChips = true,
  compact = false,
}: WisprFlowComposerProps) {
  const [text, setText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    if (onSubmit) {
      onSubmit(trimmed);
      setText('');
    } else {
      // Dispatch custom event to trigger CivixAI Voice Assistant
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('civix:open-voice-chat', {
            detail: { query: trimmed },
          })
        );
        setText('');
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleChipClick = (promptQuery: string) => {
    setText(promptQuery);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const handleClear = () => {
    setText('');
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  return (
    <div
      className={`relative w-full rounded-2xl transition-all duration-300 ${
        compact
          ? 'bg-white/5 border border-white/10 p-2.5'
          : 'bg-[#0a0a18]/90 backdrop-blur-xl border border-white/15 p-4 sm:p-5 shadow-2xl shadow-blue-950/40'
      } ${
        isFocused
          ? 'ring-2 ring-blue-500/50 border-blue-500/60 shadow-[0_0_25px_rgba(37,99,235,0.25)]'
          : 'hover:border-white/25'
      } ${className}`}
    >
      {/* Header with Badges & Wispr Flow Instructions */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs sm:text-sm font-semibold text-white tracking-wide">
              Voice-First Civic Discovery
            </span>
            <Badge
              variant="outline"
              className="text-[10px] sm:text-xs text-blue-300 border-blue-500/30 bg-blue-500/10 font-normal"
            >
              Wispr Flow Ready
            </Badge>
          </div>

          <WisprFlowGuideModal />
        </div>
      )}

      {/* Main Standard HTML Textarea for Flow & Keyboard */}
      <form onSubmit={handleSubmit} className="relative flex flex-col gap-2">
        <label htmlFor={id} className="sr-only">
          बोलकर या लिखकर अपनी जरूरत बताएं (Civic Benefit Query)
        </label>

        <textarea
          id={id}
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={minRows}
          autoFocus={autoFocus}
          className="w-full resize-none bg-transparent text-sm sm:text-base text-slate-100 placeholder:text-slate-400 focus:outline-none leading-relaxed selection:bg-blue-600/40"
        />

        {/* Action Controls & Editable Transcription Review */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            {text.length > 0 ? (
              <>
                <span className="text-emerald-400 font-medium">
                  {text.trim().split(/\s+/).length} शब्द (Review & Edit before sending)
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClear}
                  className="h-6 px-1.5 text-xs text-slate-400 hover:text-red-400"
                >
                  <X className="w-3 h-3 mr-1" />
                  साफ करें
                </Button>
              </>
            ) : (
              <span className="hidden sm:inline text-slate-400">
                💡 <span className="text-slate-300">Tip:</span> Textarea पर टैप करके Wispr Bubble से बोलें
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <Button
              type="submit"
              disabled={!text.trim()}
              className="h-9 px-4 sm:px-5 text-xs sm:text-sm font-semibold rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed gap-2"
            >
              <span>योजनाएं खोजें</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </form>

      {/* Suggested Prompt Chips */}
      {showChips && !compact && (
        <div className="mt-3.5 pt-3 border-t border-white/5">
          <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-2">
            अक्सर पूछे जाने वाले सवाल (Tap to test):
          </p>
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {SAMPLE_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleChipClick(prompt.query)}
                className="text-xs bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg border border-white/10 hover:border-blue-500/30 transition-all text-left"
              >
                {prompt.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
