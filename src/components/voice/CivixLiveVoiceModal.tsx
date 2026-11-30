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
  Sparkles,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  Radio,
  Keyboard,
  KeyRound,
  RotateCcw,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { handleCivixChatQuery, DetailedSchemeRecommendation } from '@/lib/civix-chat-service';

/**
 * Exact, honest UI states as mandated by specification:
 * idle | requesting_permission | connecting | listening | processing | speaking | error
 */
export type LiveVoiceState =
  | 'idle'
  | 'requesting_permission'
  | 'connecting'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'error';

export type VoiceMode = 'realtime_webrtc' | 'browser_speech_fallback';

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
  const [voiceMode, setVoiceMode] = useState<VoiceMode | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCredentialMissing, setIsCredentialMissing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [assistantSpokenText, setAssistantSpokenText] = useState('');
  const [localHistory, setLocalHistory] = useState<Array<{ role: 'user' | 'bot'; text: string }>>(conversationHistory);
  const [activeSchemes, setActiveSchemes] = useState<DetailedSchemeRecommendation[]>([]);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(true);

  // WebRTC & Audio References
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Speech Recognition & Local Synthesis References
  const recognitionRef = useRef<any>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isSpeakingRef = useRef<boolean>(false);
  const profileRef = useRef<Record<string, any>>(currentProfile);

  // Sync profile ref
  useEffect(() => {
    profileRef.current = currentProfile;
  }, [currentProfile]);

  // Sync conversation history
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
    if (remoteAudioRef.current) {
      remoteAudioRef.current.pause();
    }
    if (dataChannelRef.current && dataChannelRef.current.readyState === 'open') {
      try {
        dataChannelRef.current.send(JSON.stringify({ type: 'response.cancel' }));
      } catch (e) {}
    }
    isSpeakingRef.current = false;
  }, []);

  // Web Audio Visualizer Setup
  const setupAudioVisualizer = useCallback((stream: MediaStream) => {
    try {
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

        // Barge-in: if assistant is speaking and user voice level crosses threshold
        if (isSpeakingRef.current && normalized > 18) {
          stopAssistantSpeech();
          setState('listening');
          setAssistantSpokenText('');
        }

        animFrameRef.current = requestAnimationFrame(checkAudio);
      };

      checkAudio();
    } catch (err: any) {
      console.warn('Audio analyser setup note:', err);
    }
  }, [stopAssistantSpeech]);

  // Comprehensive Resource Teardown
  const teardownAudio = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (dataChannelRef.current) {
      dataChannelRef.current.close();
      dataChannelRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch (e) {}
      audioContextRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    setAudioLevel(0);
    setVoiceMode(null);
  }, []);

  // Text-To-Speech Playback for Browser Fallback
  const speakLocalAssistant = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setState('listening');
      return;
    }

    stopAssistantSpeech();
    setState('speaking');
    isSpeakingRef.current = true;
    setAssistantSpokenText(text);

    const cleanText = text
      .replace(/[*#_`~[\]]/g, '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[•✅ℹ️⚠️🛡️🏛️🚜💳👵💰🏪🎓]/g, '')
      .replace(/\n+/g, '. ')
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utteranceRef.current = utterance;

    const isHindi = /[\u0900-\u097F]/.test(cleanText) || cleanText.includes('hai') || cleanText.includes('aap');
    utterance.lang = isHindi ? 'hi-IN' : 'en-IN';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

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

  // Process User Query Through Conversational Statutory Engine
  const processUserSpeech = useCallback(async (userText: string) => {
    if (!userText.trim()) {
      setState('listening');
      return;
    }

    setState('processing');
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

      speakLocalAssistant(response.answer);
    } catch (err: any) {
      console.error('Error processing speech in CivixChatService:', err);
      const fallback = 'Maaf kijiye, humein jankari jodne mein pareshani hui. Kripya punah bole.';
      speakLocalAssistant(fallback);
    }
  }, [localHistory, onNewMessage, onProfileUpdate, speakLocalAssistant]);

  // Setup WebRTC Data Channel Events for OpenAI Realtime
  const setupDataChannelEvents = useCallback((dc: RTCDataChannel) => {
    dc.onopen = () => {
      setVoiceMode('realtime_webrtc');
      setState('listening');
    };

    dc.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data);

        // Barge-in: user started speaking
        if (msg.type === 'input_audio_buffer.speech_started') {
          stopAssistantSpeech();
          setState('listening');
          setAssistantSpokenText('');
        }

        // Assistant streaming text
        if (msg.type === 'response.audio_transcript.delta') {
          setState('speaking');
          setAssistantSpokenText((prev) => prev + msg.delta);
        }

        // Assistant speech completed
        if (msg.type === 'response.audio_transcript.done') {
          setState('listening');
          if (msg.transcript) {
            setLocalHistory((prev) => [...prev, { role: 'bot', text: msg.transcript }]);
            onNewMessage?.({ role: 'bot', text: msg.transcript });
          }
        }

        // User speech transcription completed
        if (msg.type === 'conversation.item.input_audio_transcription.completed') {
          const userQuery = msg.transcript?.trim();
          if (userQuery) {
            setTranscript(userQuery);
            setLocalHistory((prev) => [...prev, { role: 'user', text: userQuery }]);
            onNewMessage?.({ role: 'user', text: userQuery });
          }
        }

        // Realtime Function Call: execute private CivixAI tools
        if (msg.type === 'response.function_call_arguments.done') {
          setState('processing');
          const callId = msg.call_id;
          const functionName = msg.name;
          const parsedArgs = JSON.parse(msg.arguments || '{}');

          try {
            const toolRes = await fetch('/api/realtime/tools', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: functionName,
                arguments: parsedArgs,
                conversationHistory: localHistory,
              }),
            });
            const toolData = await toolRes.json();

            if (toolData.evaluatedSchemes?.length > 0) {
              setActiveSchemes(toolData.evaluatedSchemes);
            }
            if (toolData.updatedProfile) {
              profileRef.current = toolData.updatedProfile;
              onProfileUpdate?.(toolData.updatedProfile);
            }

            dc.send(
              JSON.stringify({
                type: 'conversation.item.create',
                item: {
                  type: 'function_call_output',
                  call_id: callId,
                  output: JSON.stringify(toolData),
                },
              })
            );
            dc.send(JSON.stringify({ type: 'response.create' }));
          } catch (toolErr) {
            console.error('Error executing Realtime tool:', toolErr);
          }
        }
      } catch (e) {
        console.warn('Realtime data channel parse warning:', e);
      }
    };
  }, [localHistory, onNewMessage, onProfileUpdate, stopAssistantSpeech]);

  // Start Browser Speech Recognition Fallback
  const startBrowserSpeechRecognition = useCallback(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMessage(
        'Speech recognition is not supported in this browser. Please use Google Chrome, Edge, or use Wispr Flow external dictation.'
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
          setState('processing');

          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = setTimeout(() => {
            processUserSpeech(final);
          }, 800);
        }
      };

      recognition.onerror = (event: any) => {
        if (event.error === 'not-allowed') {
          setErrorMessage('Microphone access was denied. Please allow microphone permissions in your browser address bar.');
          setState('error');
        }
      };

      recognition.onend = () => {
        if (isOpen && state !== 'error' && !isMuted) {
          try {
            recognition.start();
          } catch (e) {}
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
      setVoiceMode('browser_speech_fallback');
      setState('listening');
      setErrorMessage(null);
    } catch (err: any) {
      console.warn('Speech recognition start failed:', err);
      setState('error');
    }
  }, [isOpen, processUserSpeech, state, stopAssistantSpeech]);

  // Activate Browser Speech Fallback on demand
  const handleActivateFallback = useCallback(async () => {
    setState('requesting_permission');
    setErrorMessage(null);
    setIsCredentialMissing(false);

    try {
      if (!mediaStreamRef.current && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        setupAudioVisualizer(stream);
      }
      startBrowserSpeechRecognition();
    } catch (err: any) {
      setState('error');
      setErrorMessage(
        err.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Please allow microphone access in your browser settings.'
          : 'Unable to access your microphone hardware.'
      );
    }
  }, [setupAudioVisualizer, startBrowserSpeechRecognition]);

  // Main Live Voice Initialization Routine
  useEffect(() => {
    if (!isOpen) {
      stopAssistantSpeech();
      teardownAudio();
      setState('idle');
      return;
    }

    let active = true;
    setErrorMessage(null);
    setIsCredentialMissing(false);

    // 1. Secure context check
    if (
      typeof window !== 'undefined' &&
      !window.isSecureContext &&
      location.hostname !== 'localhost' &&
      location.hostname !== '127.0.0.1'
    ) {
      setState('error');
      setErrorMessage('Microphone access requires a secure HTTPS or localhost context.');
      return;
    }

    async function initLiveVoice() {
      try {
        // 2. Request microphone permission
        setState('requesting_permission');
        if (!navigator.mediaDevices?.getUserMedia) {
          setState('error');
          setErrorMessage('Microphone hardware is not available on this device.');
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        mediaStreamRef.current = stream;
        setupAudioVisualizer(stream);

        // 3. Connect to backend Realtime session
        setState('connecting');
        const sessionRes = await fetch('/api/realtime/session', { method: 'POST' });
        const sessionData = await sessionRes.json();

        // 4. Handle unconfigured or missing credentials
        if (!sessionData.ok) {
          if (active) {
            setState('error');
            setIsCredentialMissing(true);
            setErrorMessage(
              'OpenAI Realtime API is not configured on the server (OPENAI_API_KEY is missing in .env). You can use Browser Speech Fallback right now without any key.'
            );
          }
          return;
        }

        // 5. Connect WebRTC if ephemeral client secret exists
        if (sessionData.ok && sessionData.client_secret) {
          const pc = new RTCPeerConnection();
          peerConnectionRef.current = pc;

          pc.onconnectionstatechange = () => {
            if (!active) return;
            if (pc.connectionState === 'connected') {
              setVoiceMode('realtime_webrtc');
              setState('listening');
            } else if (pc.connectionState === 'connecting') {
              setState('connecting');
            } else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
              setState('error');
              setErrorMessage('WebRTC connection failed. You can use Browser Speech Fallback.');
            }
          };

          pc.ontrack = (event) => {
            if (remoteAudioRef.current) {
              remoteAudioRef.current.srcObject = event.streams[0];
            }
          };

          stream.getTracks().forEach((track) => pc.addTrack(track, stream));

          const dc = pc.createDataChannel('oai-events');
          dataChannelRef.current = dc;
          setupDataChannelEvents(dc);

          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);

          const model = sessionData.model || 'gpt-4o-realtime-preview-2024-12-17';
          const sdpRes = await fetch(`https://api.openai.com/v1/realtime?model=${model}`, {
            method: 'POST',
            body: offer.sdp,
            headers: {
              Authorization: `Bearer ${sessionData.client_secret}`,
              'Content-Type': 'application/sdp',
            },
          });

          if (sdpRes.ok) {
            const answerSdp = await sdpRes.text();
            await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
            return;
          } else {
            if (active) {
              setState('error');
              setErrorMessage('Realtime SDP handshake failed. You can switch to Browser Voice Fallback.');
            }
          }
        }
      } catch (err: any) {
        console.warn('Live voice session initialization notice:', err);
        if (active) {
          setState('error');
          setErrorMessage(
            err.name === 'NotAllowedError'
              ? 'Microphone permission was denied. Please allow microphone access in your browser address bar.'
              : 'Unable to access microphone or connect to voice services.'
          );
        }
      }
    }

    initLiveVoice();

    return () => {
      active = false;
      stopAssistantSpeech();
      teardownAudio();
    };
  }, [isOpen, setupAudioVisualizer, setupDataChannelEvents, stopAssistantSpeech, teardownAudio]);

  // Toggle Mute
  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      setState('listening');
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getAudioTracks().forEach((t) => (t.enabled = true));
      }
      try {
        recognitionRef.current?.start();
      } catch (e) {}
    } else {
      setIsMuted(true);
      setState('idle');
      stopAssistantSpeech();
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getAudioTracks().forEach((t) => (t.enabled = false));
      }
      try {
        recognitionRef.current?.stop();
      } catch (e) {}
    }
  };

  // State Labels & Visual Badges
  const getStateInfo = () => {
    switch (state) {
      case 'requesting_permission':
        return {
          label: 'Requesting microphone permission...',
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          orbColor: 'from-amber-600 via-orange-500 to-yellow-500',
          glow: 'rgba(245, 158, 11, 0.4)',
        };
      case 'connecting':
        return {
          label: 'Connecting to Realtime...',
          badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
          orbColor: 'from-blue-600 via-indigo-500 to-purple-600',
          glow: 'rgba(59, 130, 246, 0.4)',
        };
      case 'listening':
        return {
          label: 'Listening...',
          badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          orbColor: 'from-blue-600 via-emerald-500 to-teal-400',
          glow: 'rgba(16, 185, 129, 0.4)',
        };
      case 'processing':
        return {
          label: 'Checking statutory rules...',
          badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
          orbColor: 'from-indigo-600 via-purple-500 to-pink-500',
          glow: 'rgba(168, 85, 247, 0.4)',
        };
      case 'speaking':
        return {
          label: 'Speaking (Tap orb to interrupt)...',
          badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
          orbColor: 'from-cyan-500 via-blue-600 to-indigo-700',
          glow: 'rgba(59, 130, 246, 0.4)',
        };
      case 'error':
        return {
          label: isCredentialMissing ? 'Live Voice Unavailable' : 'Connection Notice',
          badge: 'bg-red-500/20 text-red-300 border-red-500/30',
          orbColor: 'from-red-600 via-rose-500 to-pink-600',
          glow: 'rgba(239, 68, 68, 0.4)',
        };
      default:
        return {
          label: 'Ready',
          badge: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
          orbColor: 'from-slate-700 via-slate-600 to-slate-800',
          glow: 'rgba(100, 116, 139, 0.2)',
        };
    }
  };

  const stateInfo = getStateInfo();

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {/* Hidden audio element for WebRTC incoming assistant speech */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      <DialogContent className="max-w-2xl bg-[#070712] border-white/10 text-slate-100 p-0 overflow-hidden sm:rounded-3xl shadow-2xl">
        <DialogHeader className="p-4 border-b border-white/10 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              CivixAI Live Voice
            </DialogTitle>
            <Badge className={`text-xs ${stateInfo.badge}`}>
              {stateInfo.label}
            </Badge>

            {voiceMode === 'realtime_webrtc' && (
              <Badge className="text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <Radio className="w-2.5 h-2.5 animate-pulse text-emerald-400" />
                <span>WebRTC Connected</span>
              </Badge>
            )}

            {voiceMode === 'browser_speech_fallback' && (
              <Badge className="text-[10px] bg-blue-500/10 text-blue-300 border border-blue-500/30">
                Browser Speech Active
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 mr-6">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-xs text-slate-400 hover:text-white h-7 px-2 gap-1 border border-white/5"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Text Mode</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowTranscript(!showTranscript)}
              className="text-xs text-slate-400 hover:text-white h-7 px-2 gap-1"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{showTranscript ? 'Hide' : 'Transcript'}</span>
            </Button>
          </div>
        </DialogHeader>

        {/* Central Voice Display */}
        <div className="p-6 flex flex-col items-center justify-center text-center relative min-h-[360px]">
          <div
            className="absolute inset-0 pointer-events-none transition-all duration-700"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${stateInfo.glow} 0%, transparent 65%)`,
            }}
          />

          {/* Error / Credentials Missing Card */}
          {state === 'error' && isCredentialMissing ? (
            <div className="max-w-md w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-left z-10 space-y-4 my-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Mic className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Wispr Flow & Free Voice Available</h4>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    You do <strong>not</strong> need any paid API key to use Wispr Flow or free browser voice dictation. OpenAI Realtime WebRTC is strictly optional.
                  </p>
                </div>
              </div>

              <div className="bg-black/40 border border-white/5 rounded-xl p-3 text-[11px] text-slate-300 space-y-1.5">
                <p className="text-slate-400 font-semibold mb-1">Ready to use right now:</p>
                <p className="text-emerald-300 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span><strong>Wispr Flow:</strong> Dictate using your Wispr Flow app shortcut or bubble.</span>
                </p>
                <p className="text-blue-300 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                  <span><strong>Browser Voice:</strong> Free speech-to-text without any account or API key.</span>
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
                <Button
                  onClick={handleActivateFallback}
                  className="w-full sm:w-auto h-8 text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-xl gap-1.5"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Start Free Browser Voice</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={onClose}
                  className="w-full sm:w-auto h-8 text-xs border-white/10 text-slate-300 hover:bg-white/10 rounded-xl gap-1.5"
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Use Wispr Flow Chat</span>
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Reactive Voice Orb */}
              <div className="relative my-6 flex items-center justify-center">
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

              {/* Subtitle / Spoken Transcript Banner */}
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
                    Speak naturally in Hindi, Hinglish or English... (Tap orb to interrupt)
                  </p>
                )}
                {state === 'requesting_permission' && (
                  <p className="text-xs text-amber-300">
                    Please click &apos;Allow&apos; on your browser microphone prompt...
                  </p>
                )}
              </div>

              {/* General Error Notice */}
              {errorMessage && !isCredentialMissing && (
                <div className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300 flex items-start gap-2 max-w-md text-left z-10">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Notice</p>
                    <p>{errorMessage}</p>
                    {state === 'error' && (
                      <Button
                        size="sm"
                        onClick={handleActivateFallback}
                        className="mt-2 h-7 px-3 text-xs bg-blue-600 hover:bg-blue-500 text-white"
                      >
                        Try Browser Speech Fallback
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Controls */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 z-10">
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
                  variant="outline"
                  size="sm"
                  onClick={onClose}
                  className="rounded-full h-10 px-4 text-xs font-semibold border-white/10 text-slate-300 hover:bg-white/10 gap-1.5"
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Text Mode</span>
                </Button>

                <Button
                  variant="default"
                  size="sm"
                  onClick={onClose}
                  className="rounded-full h-10 px-5 text-xs font-semibold bg-red-600 hover:bg-red-500 text-white"
                >
                  End Voice
                </Button>
              </div>
            </>
          )}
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
