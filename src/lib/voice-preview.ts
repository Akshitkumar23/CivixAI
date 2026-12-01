'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

export interface LivePreviewPill {
  icon: string;
  label: string;
}

const PREVIEW_DISTRICTS = [
  'Bijnor', 'Lucknow', 'Kanpur', 'Varanasi', 'Meerut', 'Agra',
  'Gorakhpur', 'Prayagraj', 'Bareilly', 'Aligarh', 'Moradabad',
  'Saharanpur', 'Ayodhya', 'Jhansi', 'Muzaffarnagar', 'Mathura',
];

/**
 * Lightweight client-side entity preview while the user dictates or types,
 * before submitting to the full statutory engine.
 */
export function extractLivePreviewPills(text: string): LivePreviewPill[] {
  const trimmed = text.trim();
  if (trimmed.length < 4) return [];
  const lower = trimmed.toLowerCase();
  const pills: LivePreviewPill[] = [];

  for (const dist of PREVIEW_DISTRICTS) {
    if (lower.includes(dist.toLowerCase())) {
      pills.push({ icon: '📍', label: dist });
      break;
    }
  }

  const landMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:acre|acres|ekad|एकड़|hectare|हेक्टेयर|bigha|बीघा)/i);
  if (landMatch) {
    pills.push({ icon: '🌾', label: `${landMatch[1]} Acres/Units` });
  }

  if (/\b(?:sugarcane|ganna)\b|गन्ना/i.test(lower)) {
    pills.push({ icon: '🌱', label: 'Sugarcane' });
  } else if (/\b(?:wheat|gehu)\b|गेहूं/i.test(lower)) {
    pills.push({ icon: '🌱', label: 'Wheat' });
  } else if (/\b(?:paddy|dhan|rice)\b|धान/i.test(lower)) {
    pills.push({ icon: '🌱', label: 'Paddy' });
  }

  if (/pm[- ]?kisan|पीएम[- ]?किसान/i.test(lower)) {
    const stalled = /stalled|stopped|stuck|ruka|ruki|ekyc|e-kyc|रुका|रुकी/i.test(lower);
    pills.push({ icon: stalled ? '⚠️' : '✅', label: stalled ? 'PM-KISAN Stalled' : 'PM-KISAN' });
  }

  if (/pest|damage|keeda|nuksan|कीड़ा|नुकसान/i.test(lower)) {
    pills.push({ icon: '🛡️', label: 'Crop Distress' });
  }

  if (/\b(?:iti|btech|college|student|scholarship|tablet)\b|आईटीआई|छात्रवृत्ति/i.test(lower)) {
    pills.push({ icon: '🎓', label: 'Student / Scholarship' });
  }

  const ageMatch = lower.match(/\b(\d{2})\s*(?:years|yr|yrs|saal|sal|varsh|साल|वर्ष)/i);
  if (ageMatch && Number(ageMatch[1]) >= 60) {
    pills.push({ icon: '👵', label: `Senior (${ageMatch[1]}y)` });
  }

  if (/\b(?:shop|dukan|business|loan|svanidhi|mudra)\b|दुकान|लोन/i.test(lower)) {
    pills.push({ icon: '🏪', label: 'Shop / MSME Loan' });
  }

  return pills.slice(0, 5);
}

interface UseSpeechDictationOptions {
  lang: 'en-IN' | 'hi-IN';
  value: string;
  onChange: (next: string) => void;
  enableShortcut?: boolean;
}

export function useSpeechDictation({
  lang,
  value,
  onChange,
  enableShortcut = true,
}: UseSpeechDictationOptions) {
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const baseTextRef = useRef('');
  const latestValueRef = useRef(value);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // recognition already stopped
      }
    }
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    if (typeof window === 'undefined') return;
    setMicError(null);

    if (isListening) {
      stopListening();
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setMicError(
        lang === 'hi-IN'
          ? 'Browser mic is not supported here. Please use Google Chrome or the Wispr Flow app.'
          : 'Direct browser mic is unsupported here. Use Google Chrome or your Wispr Flow app.'
      );
      return;
    }

    try {
      baseTextRef.current = latestValueRef.current.trim();
      const recognition = new SpeechRecognition();
      recognition.lang = lang;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => setIsListening(true);

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript) {
          onChangeRef.current(
            baseTextRef.current ? `${baseTextRef.current} ${transcript}` : transcript
          );
        }
      };

      recognition.onerror = (event: any) => {
        if (event?.error === 'not-allowed' || event?.error === 'service-not-allowed') {
          setMicError('Microphone permission denied. Please allow mic access or use Wispr Flow.');
        } else if (event?.error && event.error !== 'no-speech' && event.error !== 'aborted') {
          setMicError(`Voice input notice (${event.error}). You can type or use Wispr Flow.`);
        }
        setIsListening(false);
      };

      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setMicError('Could not start microphone. Please use Wispr Flow or type your query.');
      setIsListening(false);
    }
  }, [isListening, lang, stopListening]);

  // Release mic on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // already stopped
      }
    };
  }, []);

  // Optional Alt+M keyboard shortcut to toggle dictation
  useEffect(() => {
    if (!enableShortcut || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleListening();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enableShortcut, toggleListening]);

  return {
    isListening,
    micError,
    clearMicError: () => setMicError(null),
    toggleListening,
    stopListening,
  };
}
