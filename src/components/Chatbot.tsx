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
  Smartphone,
  Keyboard,
  HelpCircle,
  FolderCheck,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { getChatbotResponse } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ReadAloudButton } from '@/components/voice/ReadAloudButton';
import { WisprFlowGuideModal } from '@/components/voice/WisprFlowGuideModal';
import { CivixLiveVoiceModal } from '@/components/voice/CivixLiveVoiceModal';
import type { DetailedSchemeRecommendation, StructuredCitizenProfile } from '@/lib/civix-chat-service';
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
  evaluatedSchemes?: DetailedSchemeRecommendation[];
  missingInfo?: string[];
  suggestionChips?: string[];
  documentChecklist?: Array<{ name: string; icon: string; detail?: string }>;
};

export default function Chatbot({ context }: { context?: any[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLiveVoiceOpen, setIsLiveVoiceOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<Record<string, any>>({});
  const [activeVoiceMode, setActiveVoiceMode] = useState<'wispr' | 'type'>('wispr');
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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
      let evaluatedSchemes = typeof botResponse === 'object' && botResponse !== null ? (botResponse.evaluatedSchemes as DetailedSchemeRecommendation[]) : undefined;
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
        <SheetContent className="flex flex-col p-0 w-full sm:max-w-md md:max-w-lg bg-[#070712] border-white/10 text-slate-100">
          {/* Header */}
          <SheetHeader className="p-4 border-b border-white/10 flex flex-row items-center justify-between">
            <SheetTitle className="font-headline flex items-center gap-2 text-white text-base">
              <Bot className="text-blue-400 w-5 h-5" />
              CivixAI Civic Assistant
            </SheetTitle>
            <div className="flex items-center gap-2 mr-6">
              {/* Live Voice Launcher Button */}
              <Button
                type="button"
                size="sm"
                onClick={() => setIsLiveVoiceOpen(true)}
                className="h-7 px-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg text-xs font-semibold gap-1 shadow-sm"
              >
                <Sparkles className="w-3 h-3 text-blue-200" />
                <span>Live Voice</span>
              </Button>
              <WisprFlowGuideModal />
            </div>
          </SheetHeader>

          {/* Messages Scroll Area */}
          <ScrollArea className="flex-grow p-4" ref={scrollAreaRef}>
            <div className="space-y-4">
              {messages.length === 0 && (
                <div className="p-6 text-center space-y-3 rounded-2xl bg-white/5 border border-white/10 my-4">
                  <div className="w-12 h-12 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center mx-auto">
                    <Bot className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold text-white text-base">CivixAI Civic Assistant</h3>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-sm mx-auto">
                    Explain your situation in Hindi, Hinglish, or English. CivixAI checks statutory rules across 157 verified Central & Uttar Pradesh Government schemes.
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
                    <button
                      type="button"
                      onClick={() =>
                        sendQuery(
                          'Mujhe beti ke future ke liye post office ya sarkari bachat yojana bataiye.'
                        )
                      }
                      className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-left transition-all"
                    >
                      👧 Daughter welfare & small savings schemes (Sukanya Samriddhi & KSY)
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

                      {/* Visual Document Checklist */}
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

                      {/* Interactive Conversational Suggestion Chips */}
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

                      {/* Evaluated Scheme Cards (Prompt Section 5 & 8: Strict Evidence Grounding) */}
                      {message.evaluatedSchemes && message.evaluatedSchemes.length > 0 && (
                        <div className="mt-3 space-y-2.5 pt-2 border-t border-white/10">
                          <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                            Verified Evidence-Based Recommendations ({message.evaluatedSchemes.length}):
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
                                    <span>{scheme.ministry} ({scheme.jurisdiction})</span>
                                  </p>
                                </div>
                                <Badge
                                  className={
                                    scheme.status === 'MATCHES_KNOWN_RULES'
                                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 shrink-0 text-[10px] px-1.5 py-0'
                                      : scheme.status === 'POSSIBLE_MATCH'
                                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30 shrink-0 text-[10px] px-1.5 py-0'
                                      : 'bg-slate-500/20 text-slate-300 border-slate-500/30 shrink-0 text-[10px] px-1.5 py-0'
                                  }
                                >
                                  {scheme.statusLabel || (scheme.status === 'MATCHES_KNOWN_RULES' ? '✅ Statutorily Eligible' : '⚠️ Possible Match')}
                                </Badge>
                              </div>

                              {/* Verified Benefit Summary */}
                              <div className="rounded bg-blue-950/30 border border-blue-900/30 px-2 py-1 text-[11px] text-blue-200">
                                <strong>Verified Benefit:</strong> {scheme.benefitAmount}
                              </div>

                              {/* Financial Product Disclaimer (Loans vs Insurance vs Savings vs Grants) */}
                              {scheme.financialDisclaimer && (
                                <div className="rounded bg-amber-500/10 border border-amber-500/20 px-2 py-1 text-[10px] text-amber-200">
                                  {scheme.financialDisclaimer}
                                </div>
                              )}

                              {/* Why it matches */}
                              {scheme.whyItMatches && scheme.whyItMatches.length > 0 && (
                                <div className="space-y-0.5">
                                  <span className="text-[10px] font-semibold text-blue-300 uppercase tracking-wider flex items-center gap-1">
                                    <Info className="w-2.5 h-2.5 text-blue-400" />
                                    Why this matches your situation:
                                  </span>
                                  <ul className="space-y-0.5 text-[11px] text-slate-300 list-disc list-inside">
                                    {scheme.whyItMatches.map((why, i) => (
                                      <li key={i}>{why}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Matched Conditions */}
                              {scheme.matchedConditions && scheme.matchedConditions.length > 0 && (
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
                              {scheme.unknownConditions && scheme.unknownConditions.length > 0 && (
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
                              {scheme.documentsRequired && scheme.documentsRequired.length > 0 && (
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

                              {/* Official Links */}
                              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                                <a
                                  href={scheme.applicationUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                                >
                                  <span>Official Portal</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>

                                <Link
                                  href={`/programmes/${scheme.id}`}
                                  className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 hover:text-white"
                                >
                                  <span>Full Details</span>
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
                            <span>View All Recommendations in Directory</span>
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
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-end gap-2 justify-start"
                  >
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback className="bg-blue-600 text-white"><Bot className="w-4 h-4" /></AvatarFallback>
                    </Avatar>
                    <div className="bg-white/10 border border-white/10 rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs text-slate-300">
                      <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                      <span>Checking statutory rules across 157 schemes...</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </ScrollArea>

          {/* Bottom Composer & Voice Input Selector */}
          <div className="p-3 border-t border-white/10 bg-[#070712]">
            {/* Input Mode Selector */}
            <div className="flex items-center justify-between px-1 mb-1.5 text-[11px] text-slate-400">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveVoiceMode('wispr');
                    textareaRef.current?.focus();
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded transition-all ${
                    activeVoiceMode === 'wispr'
                      ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3 h-3 text-blue-400" />
                  <span>Wispr Flow Dictation</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveVoiceMode('type');
                    textareaRef.current?.focus();
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded transition-all ${
                    activeVoiceMode === 'type'
                      ? 'bg-white/10 text-white border border-white/20'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Keyboard className="w-3 h-3" />
                  <span>Type</span>
                </button>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsLiveVoiceOpen(true)}
                className="h-5 px-1.5 text-[10px] text-blue-400 hover:text-blue-300 gap-1"
              >
                <Sparkles className="w-2.5 h-2.5" />
                <span>Open Live Voice</span>
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-2">
              <label htmlFor="chatbot-voice-textarea" className="sr-only">
                Type or use Wispr Flow
              </label>
              <div className="relative rounded-xl bg-white/5 border border-white/10 focus-within:border-blue-500/60 p-2">
                <textarea
                  ref={textareaRef}
                  id="chatbot-voice-textarea"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder={
                    activeVoiceMode === 'wispr'
                      ? 'Tap your Wispr Flow bubble to speak, or type here...'
                      : 'Type your question in Hindi, Hinglish, or English...'
                  }
                  rows={2}
                  className="w-full resize-none bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  autoComplete="off"
                />
                <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[11px] text-slate-400">
                  <span>
                    {input.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setInput('')}
                        className="text-slate-400 hover:text-red-400 inline-flex items-center gap-0.5"
                      >
                        <X className="w-3 h-3" /> Clear
                      </button>
                    ) : activeVoiceMode === 'wispr' ? (
                      '🎙️ Ready for Wispr Flow dictation'
                    ) : (
                      '⌨️ Standard keyboard input'
                    )}
                  </span>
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

      {/* Synchronized Realtime Live Voice Modal */}
      <CivixLiveVoiceModal
        isOpen={isLiveVoiceOpen}
        onClose={() => setIsLiveVoiceOpen(false)}
        currentProfile={userProfile}
        onProfileUpdate={(p) => setUserProfile((prev) => ({ ...prev, ...p }))}
        conversationHistory={messages.map((m) => ({ role: m.role, text: m.text }))}
        onNewMessage={(msg) => {
          setMessages((prev) => [
            ...prev,
            {
              id: Date.now() + Math.random(),
              role: msg.role,
              text: msg.text,
              evaluatedSchemes: msg.evaluatedSchemes,
            },
          ]);
        }}
      />
    </>
  );
}
