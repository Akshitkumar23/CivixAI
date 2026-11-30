'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  X,
  Sparkles,
  RefreshCw,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  Building2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { handleCivixChatQuery, DetailedSchemeRecommendation } from '@/lib/civix-chat-service';

export type LiveVoiceState =
  | 'idle'
  | 'listening'
  | 'understanding'
  | 'checking_schemes'
  | 'speaking'
  | 'muted'
  | 'error';

interface CivixLiveVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile?: Record<string, any>;
  onProfileUpdate?: (profile: Record<string, any>) => void;
  conversationHistory?: Array<{ role: 'user' | 'bot'; text: string }>;
  onNewMessage?: (msg: { role: 'user' | 'bot'; text: string; evaluatedSchemes?: DetailedSchemeRecommendation[] }) => void;
}

export function CivixLiveVoiceModal({
  isOpen,
  onClose,
  currentProfile = {},
  onProfileUpdate,
  conversationHistory = [],
  onNewMessage,
}: CivixLiveVoiceModalProps) {
  const [state, setState] = useState<LiveVoiceState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [assistantSpokenText, setAssistantSpokenText] = useState('');
  const [localHistory, setLocalHistory] = useState<Array<{ role: 'user' | 'bot'; text: string }>>(conversationHistory);
  const [activeSchemes, setActiveSchemes] = useState<DetailedSchemeRecommendation[]>([]);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(true);

  // Audio & Speech References
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isSpeakingRef = useRef<boolean>(false);
  const profileRef = useRef<Record<string, any>>(currentProfile);

  // Update profile ref
  useEffect(() => {
    profileRef.current = currentProfile;
  }, [currentProfile]);

  // Keep local history in sync
  useEffect(() => {
    if (conversationHistory.length > 0 && localHistory.length === 0) {
      setLocalHistory(conversationHistory);
    }
  }, [conversationHistory]);

  // Clean stop of assistant speech (Supports Barge-In Interruption)
  const stopAssistantSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    isSpeakingRef.current = false;
  }, []);

  // Web Audio Visualizer Setup
  const setupAudioVisualizer = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyserRef.current = analyser;

      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const checkAudio = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        const normalized = Math.min(100, Math.round((avg / 128) * 100));
        setAudioLevel(normalized);

        // ── BARGE-IN INTERRUPTION LOGIC ──
        // If the assistant is currently speaking and user voice level crosses threshold (e.g. > 18%),
        // immediately cancel speech and transition to listening!
        if (isSpeakingRef.current && normalized > 18) {
          stopAssistantSpeech();
          setState('listening');
          setAssistantSpokenText('');
        }

        animFrameRef.current = requestAnimationFrame(checkAudio);
      };

      checkAudio();
    } catch (err: any) {
      console.warn('Microphone stream access error:', err);
      setErrorMessage(
        err.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Please allow microphone access in your browser settings to use CivixAI Live Voice.'
          : 'Unable to access your microphone. Please check your hardware connections.'
      );
      setState('error');
    }
  }, [stopAssistantSpeech]);

  // Teardown Web Audio Visualizer
  const teardownAudioVisualizer = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch (e) {}
      audioContextRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  // Text-To-Speech Playback with Barge-In Support
  const speakAssistantResponse = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setState('listening');
      return;
    }

    stopAssistantSpeech();
    setState('speaking');
    isSpeakingRef.current = true;
    setAssistantSpokenText(text);

    // Clean text of markdown formatting for natural human speech
    const cleanText = text
      .replace(/[*#_`~[\]]/g, '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[•✅ℹ️⚠️🛡️🏛️🚜💳👵💰🏪🎓]/g, '')
      .replace(/\n+/g, '. ')
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utteranceRef.current = utterance;

    // Detect language
    const isHindi = /[\u0900-\u097F]/.test(cleanText) || cleanText.includes('hai') || cleanText.includes('aap');
    utterance.lang = isHindi ? 'hi-IN' : 'en-IN';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    // Voice selection
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(
      (v) => (isHindi ? v.lang.startsWith('hi') : v.lang.includes('IN') || v.lang.includes('en'))
    );
    if (preferredVoice) utterance.voice = preferredVoice;

    utterance.onend = () => {
      isSpeakingRef.current = false;
      setAssistantSpokenText('');
      setState('listening');
    };

    utterance.onerror = (e) => {
      console.warn('Speech synthesis notice:', e);
      isSpeakingRef.current = false;
      setState('listening');
    };

    window.speechSynthesis.speak(utterance);
  }, [stopAssistantSpeech]);

  // Process User Query Through Conversational Engine
  const processUserSpeech = useCallback(async (userText: string) => {
    if (!userText.trim()) {
      setState('listening');
      return;
    }

    setState('checking_schemes');
    const newHistory = [...localHistory, { role: 'user' as const, text: userText }];
    setLocalHistory(newHistory);
    onNewMessage?.({ role: 'user', text: userText });

    try {
      const response = await handleCivixChatQuery({
        query: userText,
        currentProfile: profileRef.current,
        conversationHistory: newHistory,
      });

      profileRef.current = response.updatedProfile;
      onProfileUpdate?.(response.updatedProfile);

      setLocalHistory((prev) => [...prev, { role: 'bot' as const, text: response.answer }]);
      onNewMessage?.({
        role: 'bot',
        text: response.answer,
        evaluatedSchemes: response.evaluatedSchemes,
      });

      if (response.evaluatedSchemes && response.evaluatedSchemes.length > 0) {
        setActiveSchemes(response.evaluatedSchemes);
      }

      speakAssistantResponse(response.answer);
    } catch (err: any) {
      console.error('Error processing speech in CivixChatService:', err);
      const fallback = 'Maaf kijiye, humein jankari jodne mein pareshani hui. Kripya punah bole.';
      speakAssistantResponse(fallback);
    }
  }, [localHistory, onNewMessage, onProfileUpdate, speakAssistantResponse]);

  // Speech Recognition Turn Management
  const startSpeechRecognition = useCallback(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMessage(
        'Real-time voice speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari, or use Wispr Flow external dictation.'
      );
      setState('error');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => {
        if (!isSpeakingRef.current) {
          setState('listening');
        }
      };

      recognition.onresult = (event: any) => {
        // If assistant is speaking and user speaks, barge in
        if (isSpeakingRef.current) {
          stopAssistantSpeech();
          setState('listening');
        }

        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        if (interim) {
          setInterimTranscript(interim);
        }

        if (final) {
          setTranscript(final);
          setInterimTranscript('');
          setState('understanding');

          // Silence debounce to process speech turn
          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = setTimeout(() => {
            processUserSpeech(final);
          }, 800);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition warning:', event.error);
        if (event.error === 'not-allowed') {
          setErrorMessage('Microphone access was denied. Please allow microphone access.');
          setState('error');
        }
      };

      recognition.onend = () => {
        // Auto-restart if modal is still open and not in speaking/error state
        if (isOpen && state !== 'error' && state !== 'muted') {
          try {
            recognition.start();
          } catch (e) {}
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      console.warn('Speech recognition start failed:', err);
      setState('error');
    }
  }, [isOpen, processUserSpeech, state, stopAssistantSpeech]);

  // Initialize on modal open
  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      setState('listening');
      setupAudioVisualizer();
      startSpeechRecognition();
    } else {
      stopAssistantSpeech();
      teardownAudioVisualizer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
        recognitionRef.current = null;
      }
      setState('idle');
      setAudioLevel(0);
      setTranscript('');
      setInterimTranscript('');
    }

    return () => {
      stopAssistantSpeech();
      teardownAudioVisualizer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, [isOpen, setupAudioVisualizer, startSpeechRecognition, stopAssistantSpeech, teardownAudioVisualizer]);

  // Toggle Mute
  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      setState('listening');
      try {
        recognitionRef.current?.start();
      } catch (e) {}
    } else {
      setIsMuted(true);
      setState('muted');
      stopAssistantSpeech();
      try {
        recognitionRef.current?.stop();
      } catch (e) {}
    }
  };

  // State Labels & Colors
  const getStateInfo = () => {
    switch (state) {
      case 'listening':
        return {
          label: 'Listening...',
          badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          orbColor: 'from-blue-600 via-emerald-500 to-teal-400',
          glow: 'rgba(16, 185, 129, 0.4)',
        };
      case 'understanding':
        return {
          label: 'Understanding your situation...',
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          orbColor: 'from-amber-600 via-orange-500 to-yellow-400',
          glow: 'rgba(245, 158, 11, 0.4)',
        };
      case 'checking_schemes':
        return {
          label: 'Checking statutory rules across 157 schemes...',
          badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
          orbColor: 'from-indigo-600 via-purple-500 to-pink-500',
          glow: 'rgba(168, 85, 247, 0.4)',
        };
      case 'speaking':
        return {
          label: 'Speaking (Tap or speak to interrupt)...',
          badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
          orbColor: 'from-cyan-500 via-blue-600 to-indigo-700',
          glow: 'rgba(59, 130, 246, 0.4)',
        };
      case 'muted':
        return {
          label: 'Muted',
          badge: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
          orbColor: 'from-slate-700 via-slate-600 to-slate-800',
          glow: 'rgba(100, 116, 139, 0.2)',
        };
      case 'error':
        return {
          label: 'Connection Notice',
          badge: 'bg-red-500/20 text-red-300 border-red-500/30',
          orbColor: 'from-red-600 via-rose-500 to-pink-600',
          glow: 'rgba(239, 68, 68, 0.4)',
        };
      default:
        return {
          label: 'Ready',
          badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
          orbColor: 'from-blue-600 to-indigo-600',
          glow: 'rgba(59, 130, 246, 0.3)',
        };
    }
  };

  const stateInfo = getStateInfo();

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl bg-[#070712] border-white/10 text-slate-100 p-0 overflow-hidden sm:rounded-3xl shadow-2xl">
        <DialogHeader className="p-4 border-b border-white/10 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              CivixAI Live Voice
            </DialogTitle>
            <Badge className={`text-xs ${stateInfo.badge}`}>
              {stateInfo.label}
            </Badge>
          </div>
          <div className="flex items-center gap-2 mr-6">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowTranscript(!showTranscript)}
              className="text-xs text-slate-400 hover:text-white h-7 px-2 gap-1"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{showTranscript ? 'Hide History' : 'Show History'}</span>
            </Button>
          </div>
        </DialogHeader>

        {/* Central Voice Experience */}
        <div className="p-6 flex flex-col items-center justify-center text-center relative min-h-[360px]">
          {/* Subtle Ambient Glow */}
          <div
            className="absolute inset-0 pointer-events-none transition-all duration-700"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${stateInfo.glow} 0%, transparent 65%)`,
            }}
          />

          {/* Central Reactive Voice Orb */}
          <div className="relative my-6 flex items-center justify-center">
            {/* Outer Soundwave Ripples */}
            {state === 'listening' && audioLevel > 5 && (
              <motion.div
                className="absolute w-44 h-44 rounded-full border border-emerald-400/40"
                animate={{
                  scale: [1, 1 + audioLevel / 80],
                  opacity: [0.6, 0],
                }}
                transition={{
                  repeat: Infinity,
                  duration: 1.2,
                  ease: 'easeOut',
                }}
              />
            )}

            {/* Speaking Pulse */}
            {state === 'speaking' && (
              <motion.div
                className="absolute w-48 h-48 rounded-full border border-blue-400/40"
                animate={{
                  scale: [1, 1.25, 1],
                  opacity: [0.4, 0.8, 0.4],
                }}
                transition={{
                  repeat: Infinity,
                  duration: 1.6,
                  ease: 'easeInOut',
                }}
              />
            )}

            {/* Core Orb */}
            <motion.div
              onClick={() => {
                if (state === 'speaking') {
                  stopAssistantSpeech();
                  setState('listening');
                }
              }}
              className={`w-32 h-32 rounded-full bg-gradient-to-tr ${stateInfo.orbColor} shadow-2xl flex items-center justify-center cursor-pointer transition-all duration-500 relative z-10`}
              animate={{
                scale: state === 'speaking' ? [1, 1.08, 1] : state === 'listening' ? 1 + audioLevel / 200 : 1,
              }}
              transition={{
                repeat: state === 'speaking' ? Infinity : 0,
                duration: 1.4,
              }}
            >
              {state === 'speaking' ? (
                <Volume2 className="w-12 h-12 text-white animate-pulse" />
              ) : isMuted ? (
                <MicOff className="w-10 h-10 text-white/70" />
              ) : (
                <Mic className="w-10 h-10 text-white" />
              )}
            </motion.div>
          </div>

          {/* Current Spoken / Subtitle Banner */}
          <div className="w-full max-w-lg min-h-[56px] flex flex-col items-center justify-center space-y-1 px-4 z-10">
            {interimTranscript && (
              <p className="text-sm text-blue-300 italic animate-pulse">
                &ldquo;{interimTranscript}&rdquo;
              </p>
            )}
            {transcript && !interimTranscript && state !== 'speaking' && (
              <p className="text-sm text-slate-200 font-medium">
                &ldquo;{transcript}&rdquo;
              </p>
            )}
            {state === 'speaking' && assistantSpokenText && (
              <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed bg-black/40 p-2 rounded-xl border border-white/10">
                {assistantSpokenText}
              </p>
            )}
            {state === 'listening' && !interimTranscript && (
              <p className="text-xs text-slate-400">
                Speak naturally in Hindi, Hinglish or English... (Or tap orb to interrupt)
              </p>
            )}
          </div>

          {/* Error Notice */}
          {errorMessage && (
            <div className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300 flex items-start gap-2 max-w-md text-left z-10">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Microphone notice</p>
                <p>{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Bottom Live Controls */}
          <div className="mt-6 flex items-center gap-3 z-10">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleMute}
              className={`rounded-full h-10 px-4 text-xs font-semibold gap-1.5 border-white/10 ${
                isMuted
                  ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{isMuted ? 'Unmute' : 'Mute Mic'}</span>
            </Button>

            {state === 'speaking' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  stopAssistantSpeech();
                  setState('listening');
                }}
                className="rounded-full h-10 px-4 text-xs font-semibold gap-1.5 bg-blue-600/20 text-blue-300 border-blue-500/30 hover:bg-blue-600/30"
              >
                <VolumeX className="w-4 h-4" />
                <span>Interrupt Assistant</span>
              </Button>
            )}

            <Button
              variant="default"
              size="sm"
              onClick={onClose}
              className="rounded-full h-10 px-5 text-xs font-semibold bg-red-600 hover:bg-red-500 text-white"
            >
              End Voice
            </Button>
          </div>
        </div>

        {/* Collapsible Transcript & Evidence Cards */}
        {showTranscript && (
          <div className="border-t border-white/10 bg-black/40 p-4 max-h-56 overflow-y-auto space-y-3">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>Live Conversation Transcript</span>
              <span className="text-[10px] text-slate-500">Synced with main chat</span>
            </p>

            <div className="space-y-2 text-xs">
              {localHistory.slice(-4).map((msg, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl ${
                    msg.role === 'user'
                      ? 'bg-blue-600/20 border border-blue-500/30 text-blue-100 ml-8'
                      : 'bg-white/5 border border-white/10 text-slate-200 mr-8'
                  }`}
                >
                  <span className="font-bold text-[10px] text-slate-400 block mb-0.5 uppercase">
                    {msg.role === 'user' ? 'Citizen' : 'CivixAI Assistant'}
                  </span>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                </div>
              ))}
            </div>

            {/* Quick Evidence Preview in Voice Mode */}
            {activeSchemes.length > 0 && (
              <div className="pt-2 border-t border-white/5">
                <p className="text-[11px] font-semibold text-emerald-400 mb-1.5 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified Schemes Evaluated ({activeSchemes.length}):</span>
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {activeSchemes.slice(0, 3).map((scheme) => (
                    <div
                      key={scheme.id}
                      className="rounded-lg bg-white/5 border border-white/10 p-2 min-w-[200px] text-[11px] shrink-0"
                    >
                      <span className="font-semibold text-white block truncate">{scheme.name}</span>
                      <span className="text-[10px] text-slate-400 block truncate">{scheme.ministry}</span>
                      <span className="text-[10px] text-emerald-300 font-semibold mt-1 block">
                        {scheme.statusLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
