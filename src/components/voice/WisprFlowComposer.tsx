'use client';

import React, { useState, useRef } from 'react';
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
    label: '🌾 किसान (2 एकड़ जमीन)',
    query: 'मैं उत्तर प्रदेश में 2 एकड़ जमीन वाला किसान हूँ, कौन सी सरकारी योजनाएं और सब्सिडी मिल सकती हैं?',
  },
  {
    label: '🎓 छात्र (स्कॉलरशिप)',
    query: 'मैं उत्तर प्रदेश का कॉलेज छात्र हूँ, मुझे फीस प्रतिपूर्ति और छात्रवृत्ति योजनाएं बताएं',
  },
  {
    label: '👵 वरिष्ठ नागरिक (पेंशन)',
    query: 'उत्तर प्रदेश में 60 वर्ष से अधिक उम्र के वरिष्ठ नागरिकों के लिए वृद्धावस्था पेंशन योजना की पात्रता क्या है?',
  },
  {
    label: '🏪 स्वरोजगार / दुकान लोन',
    query: 'मैं उत्तर प्रदेश में छोटी दुकान या व्यापार शुरू करना चाहता हूँ, सरकारी लोन योजनाएं बताएं',
  },
];

export function WisprFlowComposer({
  id = 'civix-voice-composer',
  placeholder = 'Wispr Flow से बोलें या यहाँ लिखें (उदा. मैं बिजनौर का किसान हूँ, 2 एकड़ जमीन है)...',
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
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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
      alert('ब्राउज़र में डायरेक्ट माइक उपलब्ध नहीं है। कृपया Google Chrome इस्तेमाल करें या Wispr Flow ऐप का उपयोग करें।');
      return;
    }

    try {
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
          setText(currentTranscript);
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
                title={isListening ? 'बोलना बंद करें' : 'माइक से बोलें (Click to Speak / Dictate)'}
              >
                <Mic className={`w-3.5 h-3.5 ${isListening ? 'animate-bounce text-white' : 'text-blue-100'}`} />
                <span>{isListening ? 'सुन रहा हूँ...' : 'बोलें (Speak)'}</span>
              </button>

              <Button
                type="submit"
                disabled={!text.trim()}
                className="h-8 sm:h-9 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 shadow-md disabled:opacity-40"
              >
                <span>योजनाएं खोजें</span>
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
