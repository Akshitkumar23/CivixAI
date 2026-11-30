'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ArrowRight, X, Mic } from 'lucide-react';
import { Button } from '@/components/ui/button';

import { WisprFlowGuideModal } from './WisprFlowGuideModal';

interface WisprFlowComposerProps {
  id?: string;
  placeholder?: string;
  onSubmit?: (query: string) => void;
  className?: string;
  autoFocus?: boolean;
  minRows?: number;
  showChips?: boolean;
}

const SAMPLE_PROMPTS = [
  {
    label: '🌾 Farmer (2 Acres Land)',
    query: 'I am a farmer in Uttar Pradesh with 2 acres of land, what government schemes and subsidies am I eligible for?',
  },
  {
    label: '🎓 Student (Scholarship)',
    query: 'I am a college student in Uttar Pradesh, help me find fee reimbursement and scholarship schemes',
  },
  {
    label: '👵 Senior Citizen (Pension)',
    query: 'What is the eligibility for old age pension for senior citizens above 60 in Uttar Pradesh?',
  },
  {
    label: '🏪 Retail / Small Business Loan',
    query: 'I want to start a small retail shop in Uttar Pradesh, what government loan schemes are available?',
  },
];

export function WisprFlowComposer({
  id = 'civix-voice-composer',
  placeholder = 'Speak with Wispr Flow or type here (e.g. I am a farmer in Bijnor with 2 acres of land)...',
  onSubmit,
  className = '',
  autoFocus = false,
  minRows = 3,
  showChips = true,
}: WisprFlowComposerProps) {
  const [text, setText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const dictationBaseRef = useRef('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Release the microphone if the composer unmounts mid-dictation
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // recognition already stopped
      }
    };
  }, []);

  const toggleListening = () => {
    if (typeof window === 'undefined') return;

    if (isListening) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Microphone is not supported in this browser. Please use Google Chrome or the Wispr Flow app.');
      return;
    }

    try {
      dictationBaseRef.current = text.trim();
      const recognition = new SpeechRecognition();
      recognition.lang = 'hi-IN';
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        if (currentTranscript) {
          setText(dictationBaseRef.current ? `${dictationBaseRef.current} ${currentTranscript}` : currentTranscript);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Error starting speech recognition:', err);
      setIsListening(false);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isListening && recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
      setIsListening(false);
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

  const handleChipClick = (query: string) => {
    setText(query);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {/* Header Info */}
      <div className="flex items-center justify-between mb-2 px-1">
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-600/10 border border-blue-500/20 text-blue-300 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Wispr Flow Ready</span>
          </span>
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
              <button
                type="button"
                onClick={toggleListening}
                className={`h-8 sm:h-9 px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all shadow-sm ${
                  isListening
                    ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse shadow-red-500/30'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/20 hover:scale-105 active:scale-95'
                }`}
                title={isListening ? 'Stop Listening' : 'Click to Speak with Microphone'}
              >
                <Mic className={`w-3.5 h-3.5 ${isListening ? 'animate-bounce text-white' : 'text-blue-100'}`} />
                <span>{isListening ? 'Listening...' : '🎙️ Speak'}</span>
              </button>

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
    </div>
  );
}
