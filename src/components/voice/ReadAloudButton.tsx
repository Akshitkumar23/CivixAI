'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Square, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ReadAloudButtonProps {
  text: string;
  lang?: 'hi-IN' | 'en-IN';
  label?: string;
  className?: string;
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  showLabel?: boolean;
}

export function ReadAloudButton({
  text,
  lang = 'hi-IN',
  className = '',
  variant = 'outline',
  size = 'sm',
  showLabel = true,
  label,
}: ReadAloudButtonProps) {
  const [isSupported, setIsSupported] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setIsSupported(true);
    }

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSpeak = () => {
    if (!isSupported || !text) return;

    const synth = window.speechSynthesis;

    // If currently playing, clicking pauses/stops
    if (isPlaying && !isPaused) {
      synth.pause();
      setIsPaused(true);
      return;
    }

    if (isPlaying && isPaused) {
      synth.resume();
      setIsPaused(false);
      return;
    }

    // Cancel any previous speech
    synth.cancel();

    // Clean text of markdown formatting / URLs for clean speech
    const cleanText = text
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // [text](url) -> text
      .replace(/[*_#`~]/g, '') // remove formatting symbols
      .replace(/https?:\/\/\S+/g, ''); // remove URLs

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utteranceRef.current = utterance;

    // Find suitable voice (prefer Hindi or Indian English)
    const voices = synth.getVoices();
    const preferredVoice = voices.find((v) =>
      lang === 'hi-IN'
        ? v.lang.includes('hi') || v.name.toLowerCase().includes('hindi')
        : v.lang.includes('en-IN') || v.lang.includes('en_IN')
    ) || voices.find((v) => v.lang.startsWith(lang.slice(0, 2))) || null;

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.lang = lang;
    utterance.rate = 0.95; // slightly relaxed pace for clarity
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      setIsPlaying(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };

    utterance.onerror = () => {
      // SpeechSynthesis error
      setIsPlaying(false);
      setIsPaused(false);
    };

    synth.speak(utterance);
  };

  const handleStop = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      setIsPaused(false);
    }
  };

  if (!isSupported) {
    return null; // Gracefully degrade on unsupported browsers
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={handleSpeak}
        className={`text-xs gap-1.5 font-medium transition-all duration-200 border-white/10 hover:border-blue-500/30 ${
          isPlaying && !isPaused
            ? 'bg-blue-600/20 text-blue-300 border-blue-500/50 shadow-[0_0_12px_rgba(59,130,246,0.3)]'
            : 'bg-white/5 text-slate-300 hover:text-white hover:bg-white/10'
        } ${className}`}
        aria-label={isPlaying ? (isPaused ? 'Resume speaking' : 'Pause speaking') : 'Read aloud in Hindi/English'}
      >
        {isPlaying && !isPaused ? (
          <>
            <Pause className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
            {showLabel && <span>{lang === 'en-IN' ? 'Pause' : 'रोकें (Pause)'}</span>}
          </>
        ) : isPlaying && isPaused ? (
          <>
            <Play className="w-3.5 h-3.5 text-amber-400" />
            {showLabel && <span>{lang === 'en-IN' ? 'Resume' : 'फिर सुनें (Resume)'}</span>}
          </>
        ) : (
          <>
            <Volume2 className="w-3.5 h-3.5 text-blue-400" />
            {showLabel && <span>{label || (lang === 'en-IN' ? 'Listen' : 'बोलकर सुनाएं')}</span>}
          </>
        )}
      </Button>

      {isPlaying && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleStop}
          className="h-7 w-7 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-full"
          title="Stop Audio"
          aria-label="Stop audio"
        >
          <Square className="w-3 h-3 fill-current" />
        </Button>
      )}
    </div>
  );
}
