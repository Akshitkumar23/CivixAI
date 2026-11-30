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
  Mic,
  FolderCheck,
  ShieldCheck,
  Info,
  Smartphone,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';
import { getChatbotResponse } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ReadAloudButton } from '@/components/voice/ReadAloudButton';
import { WisprFlowGuideModal } from '@/components/voice/WisprFlowGuideModal';
import { CivixLiveVoiceModal } from '@/components/voice/CivixLiveVoiceModal';
import type { DetailedSchemeRecommendation } from '@/lib/civix-chat-service';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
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

const PERSONAS = [
  {
    id: 'farmer',
    emoji: '🌾',
    title: 'Kisan (Farmer)',
    desc: 'Zameen, Fasal Beema, PM-Kisan',
    profilePatch: { occupation: 'farmer', state: 'Uttar Pradesh' },
    greeting: `Namaste Kisan Bhai! 🙏 Aapne **Kisan (Farmer)** chuna hai.\n\nAb niche text box mein apne **Wispr Flow bubble** se bolein ya type karein:\n• Aapke paas kitni zameen hai (acre / bigha / hectare)?\n• Zameen khud ke naam par darj hai ya parivar ke?\n• Kaun si fasal ugata hain aur kaisa labh chahiye?`,
    chips: [
      'Mere paas 2 acre zameen hai (UP)',
      'PM-KISAN Samman Nidhi chahiye',
      'Fasal Beema Yojana ki jankari',
      'Kisan Credit Card (KCC) loan',
    ],
    placeholder: 'Bolein: "Mere paas 2 acre zameen hai aur..."',
  },
  {
    id: 'student',
    emoji: '🎓',
    title: 'Chhatra (Student)',
    desc: 'Scholarship, Free Tablet, Fee',
    profilePatch: { occupation: 'student', state: 'Uttar Pradesh' },
    greeting: `Namaste! 🎓 Aapne **Student / Chhatra** chuna hai.\n\nWispr Flow se batayein:\n• Aap school mein hain ya college (course)?\n• Parivar ki annual income kitni hai?\n• Fee scholarship chahiye ya free tablet/laptop?`,
    chips: [
      'College Student (Family Income < 2.5 Lakh)',
      'UP Post-Matric Scholarship',
      'UP Free Tablet & Smartphone Scheme',
    ],
    placeholder: 'Bolein: "Main college student hoon aur family income..."',
  },
  {
    id: 'senior_citizen',
    emoji: '👵',
    title: 'Varishth Nagrik (60+)',
    desc: 'Old Age Pension, Ayushman Card',
    profilePatch: { age: 62, state: 'Uttar Pradesh', occupation: 'unemployed' },
    greeting: `Pranam! 👵 Aapne **Varishth Nagrik (Senior Citizen)** chuna hai.\n\nWispr Flow se batayein:\n• Aapki umar (age) kitni hai?\n• Kya aapke paas BPL / Ration card hai?\n• Monthly pension chahiye ya Ayushman 5 Lakh ilaj card?`,
    chips: [
      'Umar 62 saal hai aur BPL card hai',
      'Vridhavastha (Old Age) Pension',
      'Ayushman 5 Lakh Free Ilaj Card',
    ],
    placeholder: 'Bolein: "Meri umar 64 saal hai aur BPL card hai..."',
  },
  {
    id: 'shopkeeper',
    emoji: '🏪',
    title: 'Vyapari / MSME',
    desc: 'Kirana, Street Vendor, Mudra',
    profilePatch: { occupation: 'business', state: 'Uttar Pradesh' },
    greeting: `Namaste Vyapari Ji! 🏪 Aapne **Chhota Vyapari / MSME** chuna hai.\n\nWispr Flow se batayein:\n• Aapki dukan ya business kis cheez ka hai?\n• Kitna working capital ya loan chahiye?\n• Dukan shahar (urban) mein hai ya gramin mein?`,
    chips: [
      'Kirana / Retail shopkeeper',
      'PM SVANidhi ₹50,000 Loan',
      'Pradhan Mantri Mudra Loan',
      'UP CM-YUVA Swarojgar Loan',
    ],
    placeholder: 'Bolein: "Meri choti dukan hai aur loan chahiye..."',
  },
  {
    id: 'woman',
    emoji: '👩',
    title: 'Mahila Kalyan / SHG',
    desc: 'Kanya Sumangala, Vidhwa Pension',
    profilePatch: { gender: 'female', state: 'Uttar Pradesh' },
    greeting: `Namaste! 👩 Aapne **Mahila Kalyan / SHG** chuna hai.\n\nWispr Flow se batayein:\n• Kanya Sumangala beti ki sahayata chahiye ya Vidhwa Pension?\n• Mahila SHG loan chahiye ya Free Silai Machine yojana?`,
    chips: [
      'Beti ke liye Kanya Sumangala Yojana',
      'UP Vidhwa (Destitute Women) Pension',
      'Mahila Self-Help Group (SHG) Madad',
    ],
    placeholder: 'Bolein: "Mujhe beti ki padhai ke liye sahayata chahiye..."',
  },
  {
    id: 'youth',
    emoji: '💼',
    title: 'Yuva / Berozgar',
    desc: 'PMKVY, Vishwakarma, Skill',
    profilePatch: { state: 'Uttar Pradesh', occupation: 'unemployed' },
    greeting: `Namaste! 💼 Aapne **Yuva / Rozgar Search** chuna hai.\n\nWispr Flow se batayein:\n• Aapki qualification (10th/12th/Graduate/ITI) kya hai?\n• Skill training (PMKVY) chahiye ya apna kaam shuru karne ke liye toolkit/loan?`,
    chips: [
      'PMKVY Free Skill Training',
      'PM Vishwakarma Toolkit & Loan',
      'One District One Product (ODOP) UP',
    ],
    placeholder: 'Bolein: "Maine 12th pass ki hai aur skill training chahiye..."',
  },
];

export default function Chatbot({ context }: { context?: any[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLiveVoiceOpen, setIsLiveVoiceOpen] = useState(false);
  const [wisprInstruction, setWisprInstruction] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<Record<string, any>>({});
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom of chat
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

  // Handle external voice query dispatch
  useEffect(() => {
    const handleVoiceEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ query: string }>;
      if (customEvent.detail?.query) {
        setIsOpen(true);
        sendQuery(customEvent.detail.query);
      }
    };
    const handleLiveVoiceEvent = () => {
      setIsOpen(true);
      setIsLiveVoiceOpen(true);
    };
    window.addEventListener('civix:open-voice-chat', handleVoiceEvent as EventListener);
    window.addEventListener('civix:open-live-voice', handleLiveVoiceEvent);
    return () => {
      window.removeEventListener('civix:open-voice-chat', handleVoiceEvent as EventListener);
      window.removeEventListener('civix:open-live-voice', handleLiveVoiceEvent);
    };
  }, []);

  const sendQuery = async (queryText: string) => {
    if (!queryText.trim()) return;
    const userMessage: Message = { id: Date.now(), role: 'user', text: queryText };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setWisprInstruction(null);
    setIsLoading(true);

    try {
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
        const contextStr = context ? JSON.stringify(context) : '[]';
        const history = messages.map((m) => ({ role: m.role, text: m.text }));
        botResponse = await getChatbotResponse(queryText, contextStr, userProfile, history);
      }

      const text = typeof botResponse === 'string' ? botResponse : botResponse.answer;
      const redirectUrl = typeof botResponse === 'object' && botResponse !== null ? botResponse.redirectUrl : undefined;
      const evaluatedSchemes = typeof botResponse === 'object' && botResponse !== null ? (botResponse.evaluatedSchemes as DetailedSchemeRecommendation[]) : undefined;
      const missingInfo = typeof botResponse === 'object' && botResponse !== null ? botResponse.missingInfo : undefined;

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

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;
    await sendQuery(input);
  };

  const handleSelectPersona = (persona: (typeof PERSONAS)[number]) => {
    setUserProfile((prev) => ({ ...prev, ...persona.profilePatch }));

    const userMessage: Message = {
      id: Date.now(),
      role: 'user',
      text: `${persona.emoji} Main ek ${persona.title} hoon.`,
    };

    const botMessage: Message = {
      id: Date.now() + 1,
      role: 'bot',
      text: persona.greeting,
      suggestionChips: persona.chips,
    };

    setMessages([userMessage, botMessage]);
    setWisprInstruction(`Wispr Flow se bolein: ${persona.placeholder}`);
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 150);
  };

  // Handle floating Wispr Flow launcher click
  const handleWisprLauncherClick = () => {
    setIsOpen(true);
    if (messages.length === 0) {
      setWisprInstruction('Step 1: Pehle apna varg chunein ya Wispr Flow se bolein.');
    } else {
      setWisprInstruction('Use your Wispr Flow shortcut or floating bubble to dictate.');
    }
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 150);
  };

  return (
    <>
      {/* ── 1. PROMINENT FLOATING WISPR FLOW LAUNCHER (Bottom-Right, above Chat Icon) ── */}
      <div className="fixed bottom-24 right-4 sm:right-6 z-50">
        <Magnetic>
          <button
            type="button"
            onClick={handleWisprLauncherClick}
            title="Dictate with Wispr Flow: Opens chat and focuses composer"
            aria-label="Open CivixAI chat to dictate with Wispr Flow"
            className="group flex items-center gap-2 px-3.5 py-2 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-xl shadow-blue-500/25 border border-white/20 backdrop-blur-xl transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 focus:ring-offset-black"
          >
            <div className="flex items-center justify-center w-5 h-5 rounded-full bg-white/20 group-hover:bg-white/30 transition-colors">
              <Mic className="w-3 h-3 text-white" />
            </div>
            <span className="tracking-wide">Wispr Flow</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </button>
        </Magnetic>
      </div>

      {/* ── 2. FLOATING CHAT LAUNCHER (Bottom-Right) ── */}
      <div className="fixed bottom-6 right-4 sm:right-6 z-50">
        <Magnetic>
          <Button
            onClick={() => {
              setIsOpen(true);
              setWisprInstruction(null);
            }}
            className="h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-600/30 flex items-center justify-center focus:ring-2 focus:ring-blue-400 transition-transform active:scale-95"
            aria-label="Open CivixAI Chat"
          >
            <MessageCircle className="h-6 w-6" />
          </Button>
        </Magnetic>
      </div>

      {/* ── 3. CLEAN CONVERSATIONAL CHAT SHEET ── */}
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent className="flex flex-col p-0 w-full sm:max-w-md md:max-w-lg bg-[#070712] border-white/10 text-slate-100 shadow-2xl">
          {/* Streamlined Header */}
          <SheetHeader className="p-3.5 border-b border-white/10 flex flex-row items-center justify-between bg-black/40">
            <SheetTitle className="font-headline flex items-center gap-2 text-white text-sm sm:text-base font-bold">
              <div className="w-7 h-7 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <span>CivixAI Assistant</span>
                <span className="text-[10px] text-emerald-400 block font-normal leading-tight">
                  157 Verified Central & UP Schemes
                </span>
              </div>
            </SheetTitle>

            <div className="flex items-center gap-1.5 mr-6">
              {/* Reset / Change Category button */}
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setUserProfile({});
                    setWisprInstruction('Step 1: Pehle apna varg chunein ya Wispr Flow se bolein.');
                  }}
                  className="h-7 px-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-xs font-medium inline-flex items-center gap-1 transition-all"
                  title="Start Over / Change Category"
                >
                  <RotateCcw className="w-3 h-3 text-slate-400" />
                  <span>Reset</span>
                </button>
              )}

              {/* Single honest Live Voice button */}
              <Button
                type="button"
                size="sm"
                onClick={() => setIsLiveVoiceOpen(true)}
                className="h-7 px-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg text-xs font-medium gap-1 shadow-sm"
              >
                <Sparkles className="w-3 h-3 text-blue-200" />
                <span>Live Voice</span>
              </Button>

              {/* Wispr Flow guide */}
              <WisprFlowGuideModal />
            </div>
          </SheetHeader>

          {/* Messages Scroll Area */}
          <ScrollArea className="flex-grow p-4" ref={scrollAreaRef}>
            <div className="space-y-4">
              {/* Step 1: Guided Persona Discovery State */}
              {messages.length === 0 && (
                <div className="p-4 sm:p-5 space-y-3.5 rounded-2xl bg-white/[0.03] border border-white/10 my-2">
                  <div className="text-center space-y-1.5">
                    <div className="w-10 h-10 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center mx-auto">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white text-sm sm:text-base">
                        Step 1: Pehle Batayein Aap Kaun Hain?
                      </h3>
                      <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed mt-0.5">
                        Apna varg chunein, fir <strong>Wispr Flow</strong> se apni zaroorat bolein. Hum verified schemes se cross-check karenge.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {PERSONAS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectPersona(p)}
                        className="group flex flex-col items-start p-2.5 rounded-xl bg-white/[0.04] hover:bg-blue-600/15 border border-white/10 hover:border-blue-500/40 text-left transition-all hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <div className="flex items-center gap-1.5 w-full">
                          <span className="text-base">{p.emoji}</span>
                          <span className="font-semibold text-white text-xs group-hover:text-blue-300 truncate">
                            {p.title}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                          {p.desc}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="text-center pt-1 border-t border-white/5">
                    <p className="text-[11px] text-slate-500">
                      Ya seedha niche text box mein <strong>Wispr Flow</strong> se bolein.
                    </p>
                  </div>
                </div>
              )}

              {/* Message List */}
              <AnimatePresence>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.25 }}
                    className={`flex items-end gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {message.role === 'bot' && (
                      <Avatar className="h-7 w-7 shrink-0">
                        <AvatarFallback className="bg-blue-600 text-white text-xs">
                          <Bot className="w-3.5 h-3.5" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={`max-w-xs sm:max-w-sm md:max-w-md rounded-2xl px-4 py-2.5 text-xs sm:text-sm ${
                        message.role === 'user'
                          ? 'bg-blue-600 text-white'
                          : 'bg-white/[0.07] border border-white/10 text-slate-100'
                      }`}
                    >
                      <p className="whitespace-pre-wrap leading-relaxed">{message.text}</p>

                      {/* Read Aloud Button */}
                      {message.role === 'bot' && (
                        <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between">
                          <ReadAloudButton text={message.text} />
                        </div>
                      )}

                      {/* Document Checklist */}
                      {message.documentChecklist && message.documentChecklist.length > 0 && (
                        <div className="mt-3 p-2.5 rounded-xl bg-blue-950/40 border border-blue-500/20 space-y-1.5 text-xs">
                          <p className="text-[11px] font-semibold text-blue-200 flex items-center gap-1.5">
                            <FolderCheck className="w-3.5 h-3.5 text-blue-400" />
                            Required Document Checklist:
                          </p>
                          <div className="grid grid-cols-1 gap-1">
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

                      {/* Interactive Suggestion Chips */}
                      {message.suggestionChips && message.suggestionChips.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-white/10 space-y-1.5">
                          <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider flex items-center gap-1">
                            <HelpCircle className="w-3 h-3 text-blue-400" />
                            Quick Response:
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

                      {/* Verified Evidence-Based Scheme Cards */}
                      {message.evaluatedSchemes && message.evaluatedSchemes.length > 0 && (
                        <div className="mt-3 space-y-2.5 pt-2 border-t border-white/10">
                          <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                            Verified Evidence Recommendations ({message.evaluatedSchemes.length}):
                          </p>

                          {message.evaluatedSchemes.map((scheme) => (
                            <div
                              key={scheme.id}
                              className="rounded-xl bg-black/50 border border-white/10 p-2.5 space-y-2 text-xs transition-all hover:border-blue-500/30"
                            >
                              <div className="flex items-start justify-between gap-1.5">
                                <div>
                                  <h4 className="font-bold text-white text-xs sm:text-sm">{scheme.name}</h4>
                                  <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                                    <Building2 className="w-2.5 h-2.5 text-slate-500" />
                                    <span>
                                      {scheme.ministry} ({scheme.jurisdiction})
                                    </span>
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
                                  {scheme.statusLabel ||
                                    (scheme.status === 'MATCHES_KNOWN_RULES'
                                      ? '✅ Eligible'
                                      : '⚠️ Possible Match')}
                                </Badge>
                              </div>

                              {/* Verified Benefit */}
                              {scheme.benefitAmount && (
                                <div className="rounded bg-blue-950/40 border border-blue-900/40 px-2 py-1 text-[11px] text-blue-200">
                                  <strong>Verified Benefit:</strong> {scheme.benefitAmount}
                                </div>
                              )}

                              {/* Financial Disclaimer */}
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
                                    Why it matches:
                                  </span>
                                  <ul className="space-y-0.5 text-[11px] text-slate-300 list-disc list-inside">
                                    {scheme.whyItMatches.map((why, i) => (
                                      <li key={i}>{why}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Conditions Satisfied */}
                              {scheme.matchedConditions && scheme.matchedConditions.length > 0 && (
                                <div className="space-y-0.5">
                                  <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
                                    Conditions Satisfied:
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

                              {/* Conditions Not Satisfied */}
                              {scheme.unmetConditions && scheme.unmetConditions.length > 0 && (
                                <div className="space-y-0.5">
                                  <span className="text-[10px] font-semibold text-rose-400 uppercase tracking-wider">
                                    Conditions Not Satisfied:
                                  </span>
                                  <ul className="space-y-0.5 text-[11px] text-slate-400">
                                    {scheme.unmetConditions.map((cond, i) => (
                                      <li key={i} className="flex items-start gap-1">
                                        <X className="w-3 h-3 text-rose-400 shrink-0 mt-0.5" />
                                        <span>{cond}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Unknown/Missing Conditions */}
                              {scheme.unknownConditions && scheme.unknownConditions.length > 0 && (
                                <div className="space-y-0.5">
                                  <span className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider">
                                    Unknown / Needs Confirmation:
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

                              {/* Required Documents */}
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

                              {/* Official Government Portal Link */}
                              <div className="pt-1.5 border-t border-white/10 flex items-center justify-between">
                                <a
                                  href={scheme.applicationUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-1"
                                >
                                  <span>Official Portal</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Directory Fallback Button */}
                      {message.redirectUrl && (
                        <div className="mt-2.5 pt-2 border-t border-white/10">
                          <Button
                            asChild
                            size="sm"
                            className="w-full text-xs bg-blue-600 hover:bg-blue-500 text-white rounded-lg h-8"
                          >
                            <Link href={message.redirectUrl} onClick={() => setIsOpen(false)}>
                              पात्र योजनाओं की सूची देखें
                            </Link>
                          </Button>
                        </div>
                      )}
                    </div>

                    {message.role === 'user' && (
                      <Avatar className="h-7 w-7 shrink-0">
                        <AvatarFallback className="bg-slate-700 text-white text-xs">
                          <User className="w-3.5 h-3.5" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </motion.div>
                ))}

                {/* Loading State */}
                {isLoading && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 text-xs text-slate-400 py-2"
                  >
                    <Avatar className="h-7 w-7 shrink-0">
                      <AvatarFallback className="bg-blue-600 text-white text-xs">
                        <Bot className="w-3.5 h-3.5" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-400" />
                      <span>Checking 157 statutory scheme rules...</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </ScrollArea>

          {/* ── 4. CLEAN CHAT COMPOSER FOOTER ── */}
          <div className="p-3 border-t border-white/10 bg-[#05050e]">
            {/* Wispr Flow Guidance Banner (Shown when opened via Wispr launcher or requested) */}
            {wisprInstruction && (
              <div className="mb-2 p-2 rounded-xl bg-blue-950/60 border border-blue-500/30 text-xs text-blue-200 flex items-center justify-between animate-in fade-in slide-in-from-bottom-2">
                <span className="flex items-center gap-1.5 font-medium">
                  <Smartphone className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>{wisprInstruction}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setWisprInstruction(null)}
                  className="text-slate-400 hover:text-white ml-2"
                  aria-label="Dismiss hint"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
              <label htmlFor="chatbot-main-textarea" className="sr-only">
                Type question or dictate with Wispr Flow
              </label>

              <div className="relative rounded-xl bg-white/[0.04] border border-white/10 focus-within:border-blue-500/60 p-2.5 transition-colors">
                <textarea
                  ref={textareaRef}
                  id="chatbot-main-textarea"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="Type or use Wispr Flow bubble to dictate..."
                  rows={2}
                  className="w-full resize-none bg-transparent text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  autoComplete="off"
                />

                <div className="flex items-center justify-between pt-1.5 border-t border-white/5 text-[11px] text-slate-400">
                  <div className="flex items-center gap-2">
                    {input.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setInput('')}
                        className="text-slate-400 hover:text-red-400 inline-flex items-center gap-0.5"
                      >
                        <X className="w-3 h-3" /> Clear
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-500">
                        🎙️ Dictate with Wispr Flow or keyboard
                      </span>
                    )}
                  </div>

                  <Button
                    type="submit"
                    size="sm"
                    disabled={!input.trim() || isLoading}
                    className="h-7 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold gap-1 transition-all"
                  >
                    <span>Send</span>
                    <Send className="w-3 h-3" />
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
