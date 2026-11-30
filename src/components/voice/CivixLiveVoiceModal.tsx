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
  RefreshCw,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { handleCivixChatQuery, DetailedSchemeRecommendation } from '@/lib/civix-chat-service';

export type LiveVoiceState =
  | 'idle'
  | 'connecting'
  | 'reconnecting'
  | 'listening'
  | 'understanding'
  | 'checking_schemes'
  | 'speaking'
  | 'muted'
  | 'permission_required'
  | 'unavailable'
  | 'error';

export type ConnectionMode =
  | 'connecting'
  | 'realtime_webrtc'
  | 'browser_voice_fallback'
  | 'unavailable';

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
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('connecting');
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [setupGuideMessage, setSetupGuideMessage] = useState<string | null>(null);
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

  // Speech Recognition & Synthesis Fallback References
  const recognitionRef = useRef<any>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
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
    if (remoteAudioRef.current) {
      remoteAudioRef.current.pause();
    }
    // If connected to Realtime via data channel, signal cancellation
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

        // ── BARGE-IN INTERRUPTION ──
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

  // Teardown Visualizer & Media Streams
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
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    setIsRealtimeConnected(false);
    setAudioLevel(0);
  }, []);

  // Text-To-Speech Playback for Interactive Browser Fallback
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

  // Process User Query Through Conversational Engine (Interactive Browser Fallback Mode)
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
      setIsRealtimeConnected(true);
      setState('listening');
    };

    dc.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data);

        // Speech Started: Barge-in interruption
        if (msg.type === 'input_audio_buffer.speech_started') {
          stopAssistantSpeech();
          setState('listening');
          setAssistantSpokenText('');
        }

        // Assistant Audio Streaming Subtitle
        if (msg.type === 'response.audio_transcript.delta') {
          setState('speaking');
          setAssistantSpokenText((prev) => prev + msg.delta);
        }

        // Assistant Audio Done
        if (msg.type === 'response.audio_transcript.done') {
          setState('listening');
          if (msg.transcript) {
            setLocalHistory((prev) => [...prev, { role: 'bot', text: msg.transcript }]);
            onNewMessage?.({ role: 'bot', text: msg.transcript });
          }
        }

        // User Whisper Transcription Completed
        if (msg.type === 'conversation.item.input_audio_transcription.completed') {
          const userQuery = msg.transcript?.trim();
          if (userQuery) {
            setTranscript(userQuery);
            setLocalHistory((prev) => [...prev, { role: 'user', text: userQuery }]);
            onNewMessage?.({ role: 'user', text: userQuery });
          }
        }

        // Realtime Function Call Arguments Done -> Invoke Deterministic Scheme Tools
        if (msg.type === 'response.function_call_arguments.done') {
          setState('checking_schemes');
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

            // Return tool output to Realtime model to generate conversational voice reply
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

  // Initialize Speech Recognition for Interactive Browser Fallback
  const startSpeechRecognition = useCallback(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMessage(
        'Browser Speech recognition is not supported in this browser. Please use Chrome, Edge, or Wispr Flow dictation.'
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
          setState('understanding');

          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = setTimeout(() => {
            processUserSpeech(final);
          }, 800);
        }
      };

      recognition.onerror = (event: any) => {
        if (event.error === 'not-allowed') {
          setState('permission_required');
          setErrorMessage('Microphone access was denied. Please allow microphone access in your browser settings.');
        }
      };

      recognition.onend = () => {
        if (isOpen && state !== 'error' && state !== 'muted' && state !== 'unavailable' && state !== 'permission_required') {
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

  // Activate Browser Fallback Mode Manually
  const activateBrowserFallback = useCallback(async () => {
    setConnectionMode('browser_voice_fallback');
    setState('connecting');
    setErrorMessage(null);
    setSetupGuideMessage(null);

    try {
      if (!mediaStreamRef.current && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        setupAudioVisualizer(stream);
      }
      setState('listening');
      startSpeechRecognition();
    } catch (err: any) {
      if (err.name === 'NotAllowedError') {
        setState('permission_required');
        setErrorMessage('Microphone access was denied. Please allow microphone access in your browser site settings.');
      } else {
        setState('error');
        setErrorMessage('Unable to access your microphone hardware.');
      }
    }
  }, [setupAudioVisualizer, startSpeechRecognition]);

  // Main Session Initialization Workflow
  useEffect(() => {
    if (!isOpen) {
      stopAssistantSpeech();
      teardownAudio();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
        recognitionRef.current = null;
      }
      setState('idle');
      return;
    }

    let active = true;
    setState('connecting');
    setErrorMessage(null);
    setSetupGuideMessage(null);

    async function initSession() {
      try {
        // 1. Query backend Realtime session endpoint to check configuration
        const sessionRes = await fetch('/api/realtime/session', { method: 'POST' });
        const sessionData = await sessionRes.json();

        // 2. If OPENAI_API_KEY is not configured on the server:
        if (!sessionData.ok) {
          if (active) {
            setConnectionMode('unavailable');
            setState('unavailable');
            setIsRealtimeConnected(false);
            setSetupGuideMessage(
              sessionData.message ||
                'Live AI Voice is currently unavailable because OPENAI_API_KEY is not configured in the server environment.'
            );
          }
          return;
        }

        // 3. If OpenAI Realtime API session is active with ephemeral secret, connect WebRTC
        if (sessionData.ok && sessionData.client_secret) {
          if (!navigator.mediaDevices?.getUserMedia) {
            setErrorMessage('Microphone hardware is not available on this device.');
            setState('error');
            return;
          }

          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (!active) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          mediaStreamRef.current = stream;
          setupAudioVisualizer(stream);

          const pc = new RTCPeerConnection();
          peerConnectionRef.current = pc;

          // Monitor WebRTC Connection State
          pc.onconnectionstatechange = () => {
            if (!active) return;
            if (pc.connectionState === 'connected') {
              setIsRealtimeConnected(true);
              setConnectionMode('realtime_webrtc');
              setState('listening');
            } else if (pc.connectionState === 'connecting') {
              setState('connecting');
            } else if (pc.connectionState === 'disconnected') {
              setState('reconnecting');
            } else if (pc.connectionState === 'failed') {
              setIsRealtimeConnected(false);
              activateBrowserFallback();
            }
          };

          // Connect remote audio track
          pc.ontrack = (event) => {
            if (remoteAudioRef.current) {
              remoteAudioRef.current.srcObject = event.streams[0];
            }
          };

          // Add microphone audio track
          stream.getTracks().forEach((track) => pc.addTrack(track, stream));

          // Set up data channel
          const dc = pc.createDataChannel('oai-events');
          dataChannelRef.current = dc;
          setupDataChannelEvents(dc);

          // Create WebRTC Offer
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);

          // Negotiate SDP with OpenAI Realtime endpoint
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
            console.warn('Realtime SDP negotiation failed, activating fallback.');
            activateBrowserFallback();
          }
        }
      } catch (err: any) {
        console.warn('Live voice session initialization error:', err);
        if (active) {
          if (err.name === 'NotAllowedError') {
            setState('permission_required');
            setErrorMessage('Microphone access was denied. Please allow microphone access in your browser site settings.');
          } else {
            setErrorMessage('Unable to connect to Realtime service.');
            setState('error');
          }
        }
      }
    }

    initSession();

    return () => {
      active = false;
      stopAssistantSpeech();
      teardownAudio();
    };
  }, [isOpen, activateBrowserFallback, setupAudioVisualizer, setupDataChannelEvents, stopAssistantSpeech, teardownAudio]);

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
      setState('muted');
      stopAssistantSpeech();
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getAudioTracks().forEach((t) => (t.enabled = false));
      }
      try {
        recognitionRef.current?.stop();
      } catch (e) {}
    }
  };

  // State Labels & Styling
  const getStateInfo = () => {
    switch (state) {
      case 'connecting':
        return {
          label: 'Connecting...',
          badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
          orbColor: 'from-blue-600 via-indigo-500 to-purple-600',
          glow: 'rgba(59, 130, 246, 0.4)',
        };
      case 'reconnecting':
        return {
          label: 'Reconnecting...',
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          orbColor: 'from-amber-600 via-orange-500 to-yellow-500',
          glow: 'rgba(245, 158, 11, 0.4)',
        };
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
      case 'permission_required':
        return {
          label: 'Microphone permission required',
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          orbColor: 'from-amber-600 via-orange-500 to-red-500',
          glow: 'rgba(245, 158, 11, 0.4)',
        };
      case 'unavailable':
        return {
          label: 'Live Voice unavailable',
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
      {/* Hidden audio element for WebRTC incoming assistant speech */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      <DialogContent className="max-w-2xl bg-[#070712] border-white/10 text-slate-100 p-0 overflow-hidden sm:rounded-3xl shadow-2xl">
        <DialogHeader className="p-4 border-b border-white/10 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              CivixAI Voice
            </DialogTitle>
            <Badge className={`text-xs ${stateInfo.badge}`}>
              {stateInfo.label}
            </Badge>

            {/* STRICT NON-NEGOTIABLE: Only show Live AI Voice connected when genuine WebRTC is active */}
            {connectionMode === 'realtime_webrtc' && isRealtimeConnected && (
              <Badge className="text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <Radio className="w-2.5 h-2.5 animate-pulse text-emerald-400" />
                <span>Live AI Voice connected</span>
              </Badge>
            )}

            {connectionMode === 'browser_voice_fallback' && (
              <Badge className="text-[10px] bg-blue-500/10 text-blue-300 border border-blue-500/30">
                Browser Voice Fallback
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

          {/* If Live Voice is unavailable because OPENAI_API_KEY is not configured: display configuration card */}
          {state === 'unavailable' ? (
            <div className="max-w-md w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-left z-10 space-y-4 my-4">
              <div className="flex items-start gap-3">
                <KeyRound className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-white">Live Voice unavailable</h4>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {setupGuideMessage ||
                      'OpenAI Realtime API is not configured on the server. Permanent keys are never included in the browser build.'}
                  </p>
                </div>
              </div>

              <div className="bg-black/40 border border-white/5 rounded-xl p-3 text-[11px] text-slate-300 space-y-1 font-mono">
                <p className="text-slate-400 font-sans font-semibold mb-1">To activate Live AI Voice:</p>
                <p className="text-blue-300">1. Add OPENAI_API_KEY=sk-... to your local .env</p>
                <p className="text-slate-400">2. Verify Realtime model access</p>
                <p className="text-slate-400">3. Restart server: npm run dev</p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
                <Button
                  onClick={activateBrowserFallback}
                  className="w-full sm:w-auto h-8 text-xs bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl gap-1.5"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Browser Voice Fallback</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={onClose}
                  className="w-full sm:w-auto h-8 text-xs border-white/10 text-slate-300 hover:bg-white/10 rounded-xl gap-1.5"
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Switch to Text Mode</span>
                </Button>
              </div>
            </div>
          ) : (
            <>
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
                    <p className="font-semibold text-white">Notice</p>
                    <p>{errorMessage}</p>
                  </div>
                </div>
              )}

              {/* Bottom Live Controls */}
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
