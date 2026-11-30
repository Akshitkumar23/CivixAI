'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Bot,
  MessageCircle,
  Send,
  User,
  Loader2,
  Sparkles,
  X,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  FileText,
  Building2,
  ArrowRight,
  Mic,
  MicOff,
  HelpCircle,
  FolderCheck,
} from 'lucide-react';
import { getChatbotResponse } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ReadAloudButton } from '@/components/voice/ReadAloudButton';
import { WisprFlowGuideModal } from '@/components/voice/WisprFlowGuideModal';
import type { SchemeEvaluationResult } from '@/lib/eligibility-engine';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion, AnimatePresence } from 'framer-motion';
import Magnetic from './Magnetic';
import Link from 'next/link';

type Message = {
  id: number;
  role: 'user' | 'bot';
  text: string;
  redirectUrl?: string;
  evaluatedSchemes?: SchemeEvaluationResult[];
  missingInfo?: string[];
  suggestionChips?: string[];
  documentChecklist?: Array<{ name: string; icon: string; detail?: string }>;
};

export default function Chatbot({ context }: { context?: any[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [userProfile, setUserProfile] = useState<Record<string, any>>({});
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (messages.length) {
      setTimeout(() => {
        const viewport = scrollAreaRef.current?.querySelector('div[data-radix-scroll-area-viewport]');
        if (viewport) {
          viewport.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' });
        }
      }, 100);
    }
  }, [messages]);

  const startListening = () => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('In-browser speech recognition is not supported in this browser. Please use Chrome, Edge, Safari, or use Wispr Flow.');
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch (e) {
        console.warn(e);
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript) {
          setInput(transcript);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition notice:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Speech recognition start failed:', err);
      setIsListening(false);
    }
  };

  const sendQuery = async (queryText: string) => {
    if (!queryText.trim()) return;
    const userMessage: Message = { id: Date.now(), role: 'user', text: queryText };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // 1. Direct high-performance API endpoint
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: queryText,
          context,
          currentProfile: userProfile,
          conversationHistory: messages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      let botResponse: any;

      if (res.ok) {
        botResponse = await res.json();
      } else {
        // Fallback to Server Action if API route is unreachable
        const contextStr = context ? JSON.stringify(context) : '[]';
        const history = messages.map((m) => ({ role: m.role, text: m.text }));
        botResponse = await getChatbotResponse(queryText, contextStr, userProfile, history);
      }

      let text = typeof botResponse === 'string' ? (botResponse as any) : botResponse.answer;
      let redirectUrl = typeof botResponse === 'object' && botResponse !== null ? botResponse.redirectUrl : undefined;
      let evaluatedSchemes = typeof botResponse === 'object' && botResponse !== null ? (botResponse.evaluatedSchemes as SchemeEvaluationResult[]) : undefined;
      let missingInfo = typeof botResponse === 'object' && botResponse !== null ? botResponse.missingInfo : undefined;

      if (botResponse && typeof botResponse === 'object' && botResponse.updatedProfile) {
        setUserProfile((prev) => ({ ...prev, ...botResponse.updatedProfile }));
      }

      const botMessage: Message = {
        id: Date.now() + 1,
        role: 'bot',
        text: text || 'Here are the matching schemes for your profile:',
        redirectUrl,
        evaluatedSchemes,
        missingInfo,
        suggestionChips: botResponse?.suggestionChips,
        documentChecklist: botResponse?.documentChecklist,
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error: any) {
      console.error('Chat submit error:', error);
      const isEnglish = /[a-zA-Z]{4,}/.test(queryText);
      const errorMessage: Message = {
        id: Date.now() + 1,
        role: 'bot',
        text: isEnglish
          ? 'I experienced a temporary connection delay. You can directly browse all 157 verified Central & Uttar Pradesh schemes using the directory link below.'
          : 'माफ कीजिये, कुछ तकनीकी समस्या आई है। आप नीचे दिए गए लिंक से सभी 157 प्रमाणित योजनाएं देख सकते हैं।',
        redirectUrl: '/programmes',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const handleVoiceEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ query: string }>;
      if (customEvent.detail?.query) {
        setIsOpen(true);
        sendQuery(customEvent.detail.query);
      }
    };
    window.addEventListener('civix:open-voice-chat', handleVoiceEvent as EventListener);
    return () => window.removeEventListener('civix:open-voice-chat', handleVoiceEvent as EventListener);
  }, [context]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;
    await sendQuery(input);
  };

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <div className="fixed bottom-6 right-6 z-50">
            <Magnetic>
              <Button
                className="h-16 w-16 rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90"
                aria-label="Open chat"
              >
                <MessageCircle className="h-8 w-8" />
              </Button>
            </Magnetic>
          </div>
        </SheetTrigger>
        <SheetContent className="flex flex-col p-0">
          <SheetHeader className="p-4 border-b flex flex-row items-center justify-between">
            <SheetTitle className="font-headline flex items-center gap-2 text-white text-base">
              <Bot className="text-blue-400 w-5 h-5" />
              CivixAI Voice Assistant
            </SheetTitle>
            <div className="flex items-center gap-2 mr-6">
              <Badge variant="outline" className="text-[10px] text-blue-300 border-blue-500/30 bg-blue-500/10">
                Wispr Flow Ready
              </Badge>
              <WisprFlowGuideModal />
            </div>
          </SheetHeader>
          <ScrollArea className="flex-grow p-4" ref={scrollAreaRef}>
            <div className="space-y-4">
              {messages.length === 0 && (
                <div className="p-6 text-center space-y-3 rounded-2xl bg-white/5 border border-white/10 my-4">
                  <div className="w-12 h-12 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center mx-auto">
                    <Bot className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold text-white text-base">Welcome to CivixAI Voice Assistant</h3>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-sm mx-auto">
                    Speak or type your requirement below. CivixAI evaluates statutory eligibility across 157 verified Central & Uttar Pradesh Government schemes.
                  </p>
                  <div className="pt-2 flex flex-col gap-1.5 text-left text-xs">
                    <p className="text-slate-400 text-[11px] font-medium uppercase tracking-wider">Tap to test prompt:</p>
                    <button
                      type="button"
                      onClick={() =>
                        sendQuery(
                          'I am a small farmer with 2 acres of land in Uttar Pradesh. What agricultural subsidies, equipment grants, and crop insurance schemes can I apply for?'
                        )
                      }
                      className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-left transition-all"
                    >
                      🌾 Small farmer with 2 acres in UP: subsidies, equipment & crop insurance
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        sendQuery(
                          'I am a college student in UP from low income family. What scholarships and free tablet schemes can I get?'
                        )
                      }
                      className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-left transition-all"
                    >
                      🎓 Student in UP looking for scholarships & DigiShakti tablet schemes
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        sendQuery(
                          'I am 62 years old living in UP, what senior citizen pensions and health benefits are available?'
                        )
                      }
                      className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-left transition-all"
                    >
                      👵 62-year-old senior citizen in UP looking for pension & Ayushman card
                    </button>
                  </div>
                </div>
              )}
              <AnimatePresence>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                    className={`flex items-end gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {message.role === 'bot' && (
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className="bg-blue-600 text-white"><Bot className="w-4 h-4" /></AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={`max-w-xs rounded-xl px-4 py-2.5 sm:max-w-sm md:max-w-md ${message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white/10 border border-white/10 text-slate-100'
                        }`}
                    >
                      <p className="whitespace-pre-wrap leading-relaxed text-sm">{message.text}</p>
                      
                      {message.role === 'bot' && (
                        <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between">
                          <ReadAloudButton text={message.text} />
                        </div>
                      )}

                      {/* Visual Document Checklist (UPCST Synopsis Page 5 & 7) */}
                      {message.documentChecklist && message.documentChecklist.length > 0 && (
                        <div className="mt-3 p-2.5 rounded-xl bg-blue-950/40 border border-blue-500/20 space-y-2">
                          <p className="text-[11px] font-semibold text-blue-200 flex items-center gap-1.5">
                            <FolderCheck className="w-3.5 h-3.5 text-blue-400" />
                            Required Document Checklist:
                          </p>
                          <div className="grid grid-cols-1 gap-1.5">
                            {message.documentChecklist.map((doc, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-2 p-1.5 rounded-lg bg-black/30 border border-white/5 text-[11px]"
                              >
                                <span className="text-base shrink-0">{doc.icon}</span>
                                <div className="leading-tight">
                                  <span className="font-semibold text-white block">{doc.name}</span>
                                  {doc.detail && (
                                    <span className="text-[10px] text-slate-400 block">{doc.detail}</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Interactive Conversational Suggestion Chips (UPCST Synopsis Page 5) */}
                      {message.suggestionChips && message.suggestionChips.length > 0 && (
                        <div className="mt-3 pt-2 border-t border-white/10 space-y-1.5">
                          <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider flex items-center gap-1">
                            <HelpCircle className="w-3 h-3 text-blue-400" />
                            Next Step / Quick Response:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {message.suggestionChips.map((chip, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => sendQuery(chip)}
                                className="text-left text-[11px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-blue-600/20 text-blue-300 hover:text-white border border-blue-500/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
                              >
                                {chip}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Evaluated Scheme Cards */}
                      {message.evaluatedSchemes && message.evaluatedSchemes.length > 0 && (
                        <div className="mt-3 space-y-2.5 pt-2 border-t border-white/10">
                          <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                            Verified Statutory Schemes ({message.evaluatedSchemes.length}):
                          </p>

                          {message.evaluatedSchemes.map((scheme) => (
                            <div
                              key={scheme.id}
                              className="rounded-xl bg-black/40 border border-white/10 p-2.5 space-y-2 text-xs transition-all hover:border-blue-500/30"
                            >
                              <div className="flex items-start justify-between gap-1.5">
                                <div>
                                  <h4 className="font-bold text-white text-xs sm:text-sm">{scheme.name}</h4>
                                  <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                                    <Building2 className="w-2.5 h-2.5 text-slate-500" />
                                    {scheme.ministry}
                                  </p>
                                </div>
                                <Badge
                                  className={
                                    scheme.status === 'ELIGIBLE'
                                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 shrink-0 text-[10px] px-1.5 py-0'
                                      : scheme.status === 'NEEDS_INFO'
                                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30 shrink-0 text-[10px] px-1.5 py-0'
                                      : 'bg-red-500/20 text-red-300 border-red-500/30 shrink-0 text-[10px] px-1.5 py-0'
                                  }
                                >
                                  {scheme.status === 'ELIGIBLE' ? '✅ Statutorily Eligible' : scheme.status === 'NEEDS_INFO' ? '⚠️ Confirm Details' : '❌ Ineligible'}
                                </Badge>
                              </div>

                              <div className="rounded bg-blue-950/30 border border-blue-900/30 px-2 py-1 text-[11px] text-blue-200">
                                <strong>Benefit:</strong> {scheme.benefitAmount}
                              </div>

                              {/* Matched Conditions */}
                              {scheme.matchedConditions.length > 0 && (
                                <div className="space-y-0.5">
                                  <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
                                    Matched Criteria:
                                  </span>
                                  <ul className="space-y-0.5 text-[11px] text-slate-300">
                                    {scheme.matchedConditions.slice(0, 3).map((cond, i) => (
                                      <li key={i} className="flex items-start gap-1">
                                        <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                                        <span>{cond}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Unknown Conditions */}
                              {scheme.unknownConditions.length > 0 && (
                                <div className="space-y-0.5">
                                  <span className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider">
                                    Confirmation Needed:
                                  </span>
                                  <ul className="space-y-0.5 text-[11px] text-slate-400">
                                    {scheme.unknownConditions.slice(0, 2).map((cond, i) => (
                                      <li key={i} className="flex items-start gap-1">
                                        <AlertCircle className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                                        <span>{cond}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Documents Required */}
                              {scheme.documentsRequired.length > 0 && (
                                <div className="pt-1 border-t border-white/5">
                                  <span className="text-[10px] text-slate-400 font-medium block mb-1">
                                    Required Documents:
                                  </span>
                                  <div className="flex flex-wrap gap-1">
                                    {scheme.documentsRequired.slice(0, 3).map((doc, i) => (
                                      <span
                                        key={i}
                                        className="inline-flex items-center gap-1 text-[10px] bg-white/5 border border-white/10 px-1.5 py-0.5 rounded text-slate-300"
                                      >
                                        <FileText className="w-2.5 h-2.5 text-blue-400" />
                                        {doc}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Links */}
                              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                                <a
                                  href={scheme.applicationUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                                >
                                  <span>Apply on Official Portal</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>

                                <Link
                                  href={`/programmes/${scheme.id}`}
                                  className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 hover:text-white"
                                >
                                  <span>Details</span>
                                  <ArrowRight className="w-2.5 h-2.5" />
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Redirect Link */}
                      {message.redirectUrl && (
                        <div className="mt-2.5 pt-2 border-t border-white/10">
                          <Link
                            href={message.redirectUrl}
                            className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 font-semibold"
                          >
                            <span>View All Recommendations</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      )}
                    </div>
                    {message.role === 'user' && (
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className="bg-slate-700 text-white"><User className="w-4 h-4" /></AvatarFallback>
                      </Avatar>
                    )}
                  </motion.div>
                ))}
                {isLoading && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-end gap-2 justify-start"
                  >
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback className="bg-blue-600 text-white"><Bot className="w-4 h-4" /></AvatarFallback>
                    </Avatar>
                    <div className="rounded-xl px-4 py-2.5 bg-white/10 border border-white/10 text-slate-300 text-xs flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                      <span>Evaluating statutory eligibility across 157 schemes...</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </ScrollArea>
          <div className="p-3 border-t border-white/10 bg-[#070712]">
            <form onSubmit={handleSubmit} className="flex flex-col gap-2">
              <label htmlFor="chatbot-voice-textarea" className="sr-only">
                Type or speak via Wispr Flow
              </label>
              <div className="relative rounded-xl bg-white/5 border border-white/10 focus-within:border-blue-500/60 p-2">
                <textarea
                  id="chatbot-voice-textarea"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="Type or speak via Wispr Flow / Mic..."
                  rows={2}
                  className="w-full resize-none bg-transparent text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none"
                  autoComplete="off"
                />
                <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[11px] text-slate-400">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={startListening}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                        isListening
                          ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse'
                          : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                      }`}
                      title="Direct In-Browser Voice Input"
                    >
                      {isListening ? (
                        <>
                          <MicOff className="w-3 h-3 text-red-400" />
                          <span>Listening...</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-3 h-3 text-blue-400" />
                          <span>Speak</span>
                        </>
                      )}
                    </button>
                    {input.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setInput('')}
                        className="text-slate-400 hover:text-red-400 inline-flex items-center gap-0.5"
                      >
                        <X className="w-3 h-3" /> Clear
                      </button>
                    )}
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!input.trim() || isLoading}
                    className="h-7 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold gap-1"
                  >
                    <span>Send</span>
                    <Send className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
