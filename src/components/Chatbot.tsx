'use client';

import { useState, useRef, useEffect } from 'react';
import { Bot, Send, User, Loader2, Sparkles, X, CheckCircle2, ExternalLink, FileText, Building2, Mic, FolderCheck, ShieldCheck, Info, Smartphone, HelpCircle, RotateCcw, Check, ClipboardList, ChevronDown, ChevronUp, Layers } from 'lucide-react';
import { getChatbotResponse } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ReadAloudButton } from '@/components/voice/ReadAloudButton';
import { WisprFlowGuideModal } from '@/components/voice/WisprFlowGuideModal';
import type { DetailedSchemeRecommendation, VoiceExtractionItem, CscSlipData } from '@/lib/civix-chat-service';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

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
  voiceExtractions?: VoiceExtractionItem[];
  cscSlip?: CscSlipData;
  voiceSummary?: string;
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
  const [wisprInstruction, setWisprInstruction] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<Record<string, any>>({});
  const [showMobileForm, setShowMobileForm] = useState(false);
  const [expandedSchemes, setExpandedSchemes] = useState<Record<string, boolean>>({});
  const [selectedCscSlip, setSelectedCscSlip] = useState<CscSlipData | null>(null);
  const [copiedSlip, setCopiedSlip] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const sendQueryRef = useRef<(query: string) => Promise<void>>(async () => {});
  const scrollAreaRef = useRef<HTMLDivElement>(null);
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
          setInput(currentTranscript);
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
      console.error('Error starting speech recognition:', err);
      setIsListening(false);
    }
  };

  const toggleScheme = (schemeId: string) => {
    setExpandedSchemes((prev) => ({
      ...prev,
      [schemeId]: !prev[schemeId],
    }));
  };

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

  // Escape key closes full-screen modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Handle external voice query dispatch
  useEffect(() => {
    const handleVoiceEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ query: string }>;
      if (customEvent.detail?.query) {
        setIsOpen(true);
        void sendQueryRef.current(customEvent.detail.query);
      }
    };
    const handleLiveVoiceEvent = () => {
      setIsOpen(true);
      setTimeout(() => textareaRef.current?.focus(), 100);
    };
    window.addEventListener('civix:open-voice-chat', handleVoiceEvent as EventListener);
    window.addEventListener('civix:open-live-voice', handleLiveVoiceEvent);
    return () => {
      window.removeEventListener('civix:open-voice-chat', handleVoiceEvent as EventListener);
      window.removeEventListener('civix:open-live-voice', handleLiveVoiceEvent);
    };
  }, []);

  // Release the microphone if the component unmounts mid-dictation
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // recognition already stopped
      }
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
      } else if (res.status === 429) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: 'bot',
            text: 'थोड़ा इंतज़ार करें — बहुत ज़्यादा अनुरोध हो गए हैं। एक मिनट बाद फिर भेजें।',
          },
        ]);
        return;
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
        voiceExtractions: botResponse?.voiceExtractions,
        cscSlip: botResponse?.cscSlip,
        voiceSummary: botResponse?.voiceSummary,
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error: any) {
      console.error('Chat submit error:', error);
      const isEnglish = /[a-zA-Z]{4,}/.test(queryText);
      const errorMessage: Message = {
        id: Date.now() + 1,
        role: 'bot',
        text: isEnglish
          ? 'I experienced a temporary connection delay. You can directly browse verified Central & State government schemes using the directory link below.'
          : 'माफ कीजिये, कुछ तकनीकी समस्या आई है। आप नीचे दिए गए लिंक से सभी प्रमाणित सरकारी योजनाएं देख सकते हैं।',
        redirectUrl: '/programmes',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    sendQueryRef.current = sendQuery;
  });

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

  // Dynamic Eligibility Form Fields derived from live speech & chat
  const formFields = [
    {
      id: 'state',
      label: 'राज्य (State)',
      value: userProfile.state || 'Uttar Pradesh',
      isFilled: true,
      badge: '✓ Confirmed',
    },
    {
      id: 'district',
      label: 'जिला (District)',
      value: userProfile.district || 'सभी जिले (All UP)',
      isFilled: Boolean(userProfile.district),
      badge: userProfile.district ? '✓ Confirmed' : 'Default',
    },
    {
      id: 'occupation',
      label: 'पेशा / श्रेणी (Category)',
      value: userProfile.occupation ? (
        userProfile.occupation === 'farmer' ? '🌾 किसान (Farmer)' :
        userProfile.occupation === 'student' ? '🎓 छात्र (Student)' :
        userProfile.occupation === 'business' ? '🏪 व्यापारी (MSME)' :
        userProfile.occupation === 'unemployed' ? '💼 युवा / बेरोजगार' :
        userProfile.occupation
      ) : 'लक्षित वर्ग चुनें',
      isFilled: Boolean(userProfile.occupation),
      badge: userProfile.occupation ? '✓ Confirmed' : '⏳ Pending',
    },
    {
      id: 'age',
      label: 'आयु (Age)',
      value: userProfile.age ? `${userProfile.age} वर्ष (Years)` : 'पूछा जाएगा',
      isFilled: Boolean(userProfile.age),
      badge: userProfile.age ? '✓ Confirmed' : 'General',
    },
    ...(userProfile.occupation === 'farmer' || userProfile.hasLand || userProfile.landSize !== undefined ? [
      {
        id: 'landSize',
        label: 'कृषि भूमि (Landholding)',
        value: userProfile.landAcres ? `${userProfile.landAcres} एकड़ (~${userProfile.landSize} हे.)` : userProfile.landSize !== undefined ? `${userProfile.landSize} ${userProfile.landUnit || 'हेक्टेयर'}` : 'पुष्टि आवश्यक',
        isFilled: userProfile.landSize !== undefined,
        badge: userProfile.landSize !== undefined ? '✓ Confirmed' : '⏳ बोलें (कितने एकड़)',
      },
      {
        id: 'landOwnership',
        label: 'भूमि स्वामित्व (Ownership)',
        value: userProfile.landOwnership === 'self_owned' ? 'स्वयं के नाम (Self-owned)' :
               userProfile.landOwnership === 'tenant' ? 'बटाई / ठेका (Tenant)' : 'पुष्टि आवश्यक',
        isFilled: Boolean(userProfile.landOwnership),
        badge: userProfile.landOwnership ? '✓ Confirmed' : '⏳ बोलें (अपने नाम / बटाई)',
      },
      {
        id: 'crop',
        label: 'मुख्य फसल (Primary Crop)',
        value: userProfile.crop ? (
          userProfile.crop === 'sugarcane' ? 'गन्ना (Sugarcane)' :
          userProfile.crop === 'wheat' ? 'गेहूं (Wheat)' :
          userProfile.crop === 'paddy' ? 'धान (Paddy)' : userProfile.crop
        ) : 'सामान्य फसलें',
        isFilled: Boolean(userProfile.crop),
        badge: userProfile.crop ? '✓ Confirmed' : '⏳ बोलें (मुख्य फसल)',
      },
      {
        id: 'existingBenefits',
        label: 'पूर्व लाभ (PM-KISAN)',
        value: userProfile.hasPmKisanStalled
          ? '⚠️ e-KYC लंबित (किस्त रुकी)'
          : userProfile.existingBenefits?.includes('PM-KISAN')
          ? 'हाँ, प्राप्त हो रहा है'
          : userProfile.hasPmKisan === false
          ? 'नहीं मिल रहा (नया लाभ संभव)'
          : 'पुष्टि आवश्यक',
        isFilled: Boolean(userProfile.hasPmKisanStalled || userProfile.existingBenefits?.includes('PM-KISAN') || userProfile.hasPmKisan === false),
        badge: userProfile.hasPmKisanStalled
          ? '⚠️ e-KYC आवश्यक'
          : (userProfile.existingBenefits?.includes('PM-KISAN') || userProfile.hasPmKisan === false)
          ? '✓ Confirmed'
          : '⏳ बोलें (हाँ / नहीं)',
      },
      ...(userProfile.cropDistress ? [{
        id: 'cropDistress',
        label: 'फसल संकट (Distress)',
        value: 'कीट प्रकोप / नुकसान रिपोर्ट',
        isFilled: true,
        badge: '✓ PMFBY दावा पात्र',
      }] : []),
      ...(userProfile.dependentStudent ? [{
        id: 'dependentStudent',
        label: 'पारिवारिक आश्रित (Family)',
        value: `पुत्र (${userProfile.dependentStudent.course} छात्र)`,
        isFilled: true,
        badge: '✓ छात्रवृत्ति पात्र',
      }] : []),
    ] : userProfile.occupation === 'student' ? [
      {
        id: 'educationLevel',
        label: 'शिक्षा स्तर (Course)',
        value: userProfile.educationLevel || 'कॉलेज / उच्च शिक्षा',
        isFilled: true,
        badge: '✓ Confirmed',
      },
      {
        id: 'annualIncome',
        label: 'पारिवारिक वार्षिक आय',
        value: userProfile.annualIncome ? `₹${userProfile.annualIncome.toLocaleString('en-IN')}` : '< ₹2.5 लाख (दायरा)',
        isFilled: Boolean(userProfile.annualIncome),
        badge: userProfile.annualIncome ? '✓ Confirmed' : '⏳ दायरा मान्य',
      },
    ] : userProfile.age >= 60 || userProfile.occupation === 'retired' ? [
      {
        id: 'seniorStatus',
        label: 'वरिष्ठ नागरिक स्थिति',
        value: '60+ वर्ष (वरिष्ठ नागरिक)',
        isFilled: true,
        badge: '✓ Confirmed',
      },
      {
        id: 'isBPL',
        label: 'राशन / BPL कार्ड',
        value: userProfile.isBPL ? 'हाँ (BPL / अंत्योदय)' : 'सामान्य',
        isFilled: Boolean(userProfile.isBPL),
        badge: userProfile.isBPL ? '✓ Confirmed' : 'पेंशन हेतु',
      },
    ] : userProfile.occupation === 'business' ? [
      {
        id: 'businessType',
        label: 'उद्यम प्रकार',
        value: 'खुदरा / छोटी दुकान (Vendor/Retail)',
        isFilled: true,
        badge: '✓ Confirmed',
      },
      {
        id: 'loanRequirement',
        label: 'ऋण आवश्यकता',
        value: '₹10,000 - ₹50,000 (PM SVANidhi/Mudra)',
        isFilled: true,
        badge: '✓ Confirmed',
      },
    ] : []),
  ];

  const filledCount = formFields.filter((f) => f.isFilled).length;
  const totalCount = formFields.length;
  const progressPercent = Math.round((filledCount / totalCount) * 100);

  return (
    <>
      {/* ── PROMINENT FLOATING WISPR FLOW DISCOVERY LAUNCHER (Bottom-Right) ── */}
      <div className="fixed bottom-6 right-4 sm:right-6 z-50">
        <Magnetic>
          <button
            type="button"
            onClick={handleWisprLauncherClick}
            title="Wispr Flow: बोलकर सरकारी योजनाएं खोजें"
            aria-label="Open CivixAI chat to dictate with Wispr Flow"
            className="group flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-2xl shadow-blue-500/30 border border-white/20 backdrop-blur-xl transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 focus:ring-offset-black"
          >
            <div className="flex items-center justify-center w-7 h-7 rounded-full bg-white/20 group-hover:bg-white/30 transition-colors">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <span className="tracking-wide">Wispr Flow</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </button>
        </Magnetic>
      </div>

      {/* ── 3. FULL-SCREEN RESPONSIVE WISPR FLOW & FORM DISCOVERY MODAL ── */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="CivixAI Voice & Scheme Discovery Assistant"
          className="fixed inset-0 z-50 bg-[#050713]/98 backdrop-blur-2xl text-slate-100 flex flex-col overflow-hidden animate-in fade-in duration-200"
        >
          {/* Top Navigation Bar */}
          <header className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-black/60 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 border border-blue-400/30 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-white text-sm sm:text-base tracking-tight">
                    CivixAI Voice & Scheme Discovery
                  </h2>
                  <Badge className="hidden sm:inline-flex bg-emerald-500/15 text-emerald-300 border-emerald-500/30 text-[10px] px-2 py-0">
                    सत्यापित पात्रता (Verified Eligibility)
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-400 leading-tight">
                  आधिकारिक सरकारी योजनाएं एवं पात्रता खोज
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Mobile Form Reference Toggle */}
              <button
                type="button"
                onClick={() => setShowMobileForm((prev) => !prev)}
                className="lg:hidden h-8 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-xs font-medium inline-flex items-center gap-1.5 transition-all"
                title="Toggle Form Reference"
              >
                <ClipboardList className="w-3.5 h-3.5 text-blue-400" />
                <span>Form ({filledCount}/{totalCount})</span>
                {showMobileForm ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>

              {/* Reset Category button */}
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setUserProfile({});
                    setWisprInstruction('Step 1: Pehle apna varg chunein ya Wispr Flow se bolein.');
                  }}
                  className="h-8 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-xs font-medium inline-flex items-center gap-1.5 transition-all"
                  title="Start Over / Change Category"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              )}

              {/* Wispr Flow Status Badge */}
              <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-600/10 border border-blue-500/20 text-xs font-medium text-blue-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Wispr Flow Ready</span>
              </div>

              <WisprFlowGuideModal />

              {/* Close Full Screen Button */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white border border-white/10 flex items-center justify-center transition-all ml-1"
                aria-label="Close full-screen discovery"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Main 12-Column Responsive Body */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* ── LEFT COLUMN: LIVE ELIGIBILITY FORM REFERENCE (4 cols on lg+) ── */}
            <aside className="hidden lg:flex lg:col-span-4 xl:col-span-4 border-r border-white/10 flex-col bg-[#04050d]/90 p-5 overflow-y-auto space-y-4">
              {/* Form Card Header */}
              <div className="space-y-1.5 pb-3 border-b border-white/10">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-white text-sm flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-blue-400" />
                    <span>पात्रता फॉर्म रेफरेंस (Eligibility Form)</span>
                  </h3>
                  <Badge className="bg-blue-600/20 text-blue-300 border-blue-500/30 text-[10px]">
                    {progressPercent}% Complete
                  </Badge>
                </div>
                <p className="text-xs text-slate-400">
                  Wispr Flow से बोलें — आपके विवरण लाइव दर्ज होते जाएंगे।
                </p>

                {/* Progress Bar */}
                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden mt-2">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Core Demographics Fields */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-400" />
                  <span>नागरिक विवरण (Demographics)</span>
                </p>
                <div className="space-y-1.5">
                  {formFields.slice(0, 4).map((f) => (
                    <div
                      key={f.id}
                      className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/10 flex items-center justify-between text-xs transition-colors"
                    >
                      <div>
                        <span className="text-[10px] text-slate-400 block">{f.label}</span>
                        <span className="font-medium text-white block mt-0.5">{f.value}</span>
                      </div>
                      <Badge
                        className={`text-[10px] px-2 py-0 border ${
                          f.isFilled
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {f.badge}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sector Specific Fields (Agriculture / Education / Business) */}
              {formFields.length > 4 && (
                <div className="space-y-2 pt-2 border-t border-white/5">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <span>क्षेत्रीय विवरण (Sector Criteria)</span>
                  </p>
                  <div className="space-y-1.5">
                    {formFields.slice(4).map((f) => (
                      <div
                        key={f.id}
                        className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/10 flex items-center justify-between text-xs transition-colors"
                      >
                        <div>
                          <span className="text-[10px] text-slate-400 block">{f.label}</span>
                          <span className="font-medium text-white block mt-0.5">{f.value}</span>
                        </div>
                        <Badge
                          className={`text-[10px] px-2 py-0 border ${
                            f.isFilled
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          }`}
                        >
                          {f.badge}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Document Status */}
              <div className="space-y-2 pt-2 border-t border-white/5">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <FolderCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>सत्यापन कागजात (Documents)</span>
                </p>
                <div className="space-y-1 text-[11px] text-slate-300">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-black/30 border border-white/5">
                    <span className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>आधार कार्ड (Aadhaar Card)</span>
                    </span>
                    <span className="text-[10px] text-slate-500">DBT Link</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-black/30 border border-white/5">
                    <span className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>बैंक पासबुक (Bank Account)</span>
                    </span>
                    <span className="text-[10px] text-slate-500">NPCI Seeded</span>
                  </div>
                </div>
              </div>

              {/* How it works guidance callout */}
              <div className="mt-auto p-3 rounded-xl bg-blue-950/30 border border-blue-500/20 text-xs text-blue-200">
                <p className="font-semibold text-blue-300 flex items-center gap-1 mb-1">
                  <Info className="w-3.5 h-3.5" />
                  <span>Wispr Flow का उपयोग कैसे करें</span>
                </p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  चैट कंपोजर पर टैप करें और Wispr Flow शॉर्टकट या फ्लोटिंग बबल से बोलें। आपके विवरण लाइव दर्ज होंगे।
                </p>
              </div>
            </aside>

            {/* ── RIGHT COLUMN: CHAT & VOICE DISCOVERY (8 cols on lg+, full width on mobile) ── */}
            <main className="col-span-1 lg:col-span-8 xl:col-span-8 flex flex-col h-full overflow-hidden bg-[#070916]">
              {/* Mobile Collapsible Form Bar */}
              {showMobileForm && (
                <div className="lg:hidden p-3 bg-[#0a0d1f] border-b border-white/10 space-y-2 animate-in slide-in-from-top duration-200 max-h-60 overflow-y-auto">
                  <div className="flex items-center justify-between text-xs pb-1 border-b border-white/5">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <ClipboardList className="w-3.5 h-3.5 text-blue-400" />
                      <span>पात्रता फॉर्म ({filledCount}/{totalCount} पूर्ण)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowMobileForm(false)}
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    {formFields.map((f) => (
                      <div key={f.id} className="p-2 rounded-lg bg-white/5 border border-white/5">
                        <span className="text-[10px] text-slate-400 block truncate">{f.label}</span>
                        <span className="font-medium text-white block text-[11px] truncate">{f.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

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
                        पहले चुनें: आप किस वर्ग से हैं?
                      </h3>
                      <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed mt-0.5">
                        अपना वर्ग चुनें, फिर <strong>Wispr Flow</strong> से बोलकर अपनी ज़रूरत बताएं।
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
                      {/* Wispr Flow Live Voice Extracted Badge Strip */}
                      {message.voiceExtractions && message.voiceExtractions.length > 0 && (
                        <div className="mb-2.5 p-2 rounded-xl bg-blue-950/40 border border-blue-500/25">
                          <p className="text-[10px] font-semibold text-blue-300 flex items-center gap-1 mb-1.5">
                            <Sparkles className="w-3 h-3 text-blue-400 animate-pulse" />
                            <span>Wispr Flow आवाज़ से पहचानी गई जानकारी:</span>
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {message.voiceExtractions.map((item, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-600/15 border border-blue-500/30 text-blue-200 text-[10px]"
                              >
                                <span>{item.icon}</span>
                                <span className="text-slate-400">{item.label}:</span>
                                <span className="font-semibold text-white">{item.value}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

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

                      {/* Voice Read-Aloud Summary Audio Bar */}
                      {message.voiceSummary && (
                        <div className="mt-2.5 p-2 rounded-xl bg-blue-600/10 border border-blue-500/25 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs text-blue-200">
                            <span className="text-base">🔊</span>
                            <span className="font-medium text-[11px]">
                              संक्षेप में सुनें (Voice Summary)
                            </span>
                          </div>
                          <ReadAloudButton text={message.voiceSummary} />
                        </div>
                      )}

                      {/* Verified Evidence-Based Scheme Names (Click to reveal details) */}
                      {message.evaluatedSchemes && message.evaluatedSchemes.length > 0 && (
                        <div className="mt-3 space-y-2 pt-2 border-t border-white/10">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                              <span>पात्र सरकारी योजनाएं ({message.evaluatedSchemes.length})</span>
                            </p>
                            <span className="text-[10px] text-slate-400">विस्तार देखने के लिए नाम पर क्लिक करें</span>
                          </div>

                          <div className="space-y-1.5">
                            {message.evaluatedSchemes.map((scheme) => {
                              const isExpanded = Boolean(expandedSchemes[scheme.id]);
                              return (
                                <div
                                  key={scheme.id}
                                  className={`rounded-xl border transition-all duration-200 overflow-hidden ${
                                    isExpanded
                                      ? 'bg-black/60 border-blue-500/40 shadow-lg shadow-blue-500/10'
                                      : 'bg-white/[0.04] border-white/10 hover:border-white/20 hover:bg-white/[0.07]'
                                  }`}
                                >
                                  {/* Clickable Header: Scheme Name + Ministry + Badge + Expand Icon */}
                                  <button
                                    type="button"
                                    onClick={() => toggleScheme(scheme.id)}
                                    className="w-full p-2.5 sm:p-3 text-left flex items-center justify-between gap-2.5 transition-colors focus:outline-none"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                                        scheme.status === 'MATCHES_KNOWN_RULES'
                                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                          : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                      }`}>
                                        <Sparkles className="w-3.5 h-3.5" />
                                      </div>
                                      <div className="min-w-0">
                                        <h4 className="font-semibold text-white text-xs sm:text-sm truncate">
                                          {scheme.name}
                                        </h4>
                                        <p className="text-[10px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
                                          <Building2 className="w-2.5 h-2.5 text-slate-500" />
                                          <span>{scheme.ministry} ({scheme.jurisdiction})</span>
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                                      <Badge
                                        className={
                                          scheme.status === 'MATCHES_KNOWN_RULES'
                                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px] px-2 py-0.5'
                                            : scheme.status === 'POSSIBLE_MATCH'
                                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px] px-2 py-0.5'
                                            : 'bg-slate-500/20 text-slate-300 border-slate-500/30 text-[10px] px-2 py-0.5'
                                        }
                                      >
                                        {scheme.statusLabel ||
                                          (scheme.status === 'MATCHES_KNOWN_RULES'
                                            ? '✅ Eligible'
                                            : '⚠️ Match')}
                                      </Badge>
                                      <div className="w-6 h-6 rounded-md bg-white/5 flex items-center justify-center text-slate-400">
                                        {isExpanded ? (
                                          <ChevronUp className="w-3.5 h-3.5 text-blue-400" />
                                        ) : (
                                          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                                        )}
                                      </div>
                                    </div>
                                  </button>

                                  {/* Expanded Details (Shown on click) */}
                                  {isExpanded && (
                                    <div className="p-3 pt-1 border-t border-white/5 space-y-2.5 text-xs animate-in slide-in-from-top-1 duration-150">
                                      {/* Verified Benefit */}
                                      {scheme.benefitAmount && (
                                        <div className="rounded-lg bg-blue-950/40 border border-blue-900/40 p-2 text-[11px] text-blue-200">
                                          <strong className="text-blue-300 font-semibold block mb-0.5">Verified Benefit:</strong>
                                          {scheme.benefitAmount}
                                        </div>
                                      )}

                                      {/* Financial Disclaimer */}
                                      {scheme.financialDisclaimer && (
                                        <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-2 text-[10px] text-amber-200">
                                          {scheme.financialDisclaimer}
                                        </div>
                                      )}

                                      {/* Why it matches */}
                                      {scheme.whyItMatches && scheme.whyItMatches.length > 0 && (
                                        <div className="space-y-1">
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
                                        <div className="space-y-1">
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

                                      {/* Required Documents */}
                                      {scheme.documentsRequired && scheme.documentsRequired.length > 0 && (
                                        <div className="pt-1.5 border-t border-white/5">
                                          <span className="text-[10px] text-slate-400 font-semibold block mb-1">
                                            Required Documents:
                                          </span>
                                          <div className="flex flex-wrap gap-1">
                                            {scheme.documentsRequired.map((doc, i) => (
                                              <span
                                                key={i}
                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-[10px] text-slate-300"
                                              >
                                                <FileText className="w-2.5 h-2.5 text-blue-400" />
                                                {doc}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                      )}

                                      {/* Official Government Portal Link */}
                                      {scheme.applicationUrl && (
                                        <div className="pt-2 border-t border-white/5">
                                          <a
                                            href={scheme.applicationUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs transition-colors"
                                          >
                                            <span>Apply on Official Portal</span>
                                            <ExternalLink className="w-3 h-3" />
                                          </a>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Jan Seva Kendra (CSC) Quick Application Token Slip */}
                      {message.cscSlip && (
                        <div className="mt-3 p-3 rounded-xl bg-gradient-to-r from-blue-950/60 via-indigo-950/50 to-purple-950/60 border border-blue-500/40 shadow-lg shadow-blue-500/10">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold text-white flex items-center gap-1.5">
                                <span className="text-base">🧾</span>
                                <span>जन सेवा केंद्र (CSC) आवेदन पर्ची तैयार है</span>
                              </p>
                              <p className="text-[10px] text-slate-300 mt-0.5">
                                टोकन: <span className="font-mono text-blue-300 font-bold">{message.cscSlip.tokenNumber}</span> • तुरंत आवेदन व आवश्यक कागजात
                              </p>
                            </div>
                            <Button
                              size="sm"
                              type="button"
                              onClick={() => setSelectedCscSlip(message.cscSlip!)}
                              className="h-8 px-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg gap-1.5 shadow-md shrink-0"
                            >
                              <span>पर्ची देखें / शेयर</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Button>
                          </div>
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
                      <span>Checking official eligibility rules...</span>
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

            {/* Voice Inspiration Prompts ("क्या बोलें?") */}
            <div className="mb-2 px-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 mb-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                <span>Wispr Flow से बोलें (या उदाहरण टैप करें):</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '🌾 फसल नुकसान व PM-KISAN रुका है', query: 'बिजनौर में 2 एकड़ जमीन है अपने नाम, गन्ने में कीड़ा लग गया और पीएम किसान रुका है' },
                  { label: '🎓 12वीं पास छात्र स्कॉलरशिप व टैबलेट', query: 'उत्तर प्रदेश में 12वीं पास करके ITI कर रहा हूँ, छात्रवृत्ति और फ्री टैबलेट योजना चाहिए' },
                  { label: '👵 उम्र 64 साल, पेंशन व 5 लाख इलाज', query: 'मेरी उम्र 64 वर्ष है और BPL कार्ड है, वृद्धावस्था पेंशन और आयुष्मान कार्ड चाहिए' },
                  { label: '🏪 दुकान हेतु ₹50,000 सरकारी लोन', query: 'उत्तर प्रदेश में छोटी दुकान शुरू करने के लिए 50,000 का सरकारी लोन चाहिए' }
                ].map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setInput(prompt.query);
                      textareaRef.current?.focus();
                    }}
                    className="text-left text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-blue-600/20 text-slate-300 hover:text-white border border-white/10 hover:border-blue-500/30 transition-all active:scale-95"
                  >
                    {prompt.label}
                  </button>
                ))}
              </div>
            </div>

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
                  placeholder="यहाँ बोलें (🎙️ बोलें दबाकर) या Wispr Flow शॉर्टकट/बबल से बोलें..."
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
                      <span className="text-[11px] text-blue-300/80 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span>Wispr Flow Dictation: Shortcut ya Bubble se bolen</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Direct Speak / Dictate Button */}
                    <button
                      type="button"
                      onClick={toggleListening}
                      className={`h-7 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm ${
                        isListening
                          ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse shadow-red-500/30'
                          : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/20 hover:scale-105 active:scale-95'
                      }`}
                      title={isListening ? 'बोलना बंद करें (Stop Listening)' : 'माइक से बोलें (Click to Speak / Dictate)'}
                    >
                      <Mic className={`w-3.5 h-3.5 ${isListening ? 'animate-bounce text-white' : 'text-blue-100'}`} />
                      <span>{isListening ? 'सुन रहा हूँ... बोलिए' : 'बोलें (Speak)'}</span>
                    </button>

                    <Button
                      type="submit"
                      size="sm"
                      disabled={!input.trim() || isLoading}
                      className="h-7 px-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold gap-1.5 transition-all shadow-sm"
                    >
                      <span>Send</span>
                      <Send className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  )}

      {/* ── 4. JAN SEVA KENDRA (CSC) TOKEN SLIP DIALOG ── */}
      {selectedCscSlip && (
        <Dialog open={Boolean(selectedCscSlip)} onOpenChange={(open) => !open && setSelectedCscSlip(null)}>
          <DialogContent className="max-w-md bg-[#090b17] border border-blue-500/30 text-slate-200 p-5 rounded-2xl shadow-2xl">
            <DialogHeader className="border-b border-white/10 pb-3 pr-8">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-blue-600/20 text-blue-300 border-blue-500/30 text-[10px]">
                  आधिकारिक आवेदन सहायता
                </Badge>
                <span className="text-[11px] font-mono font-bold text-slate-300 bg-white/5 px-2 py-0.5 rounded-md border border-white/10">
                  टोकन सं: {selectedCscSlip.tokenNumber}
                </span>
              </div>
              <DialogTitle className="text-base font-bold text-white flex items-center gap-2 mt-1">
                <span>🏛️</span>
                <span>जन सेवा केंद्र (CSC) आवेदन पर्ची</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                इसे जन सेवा केंद्र / ग्राहक सेवा केंद्र पर दिखाकर तुरंत योजनाएं लागू करवाएं।
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-2 text-xs">
              {/* Location & Beneficiary */}
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block">नागरिक निवास</span>
                  <span className="font-semibold text-white">{selectedCscSlip.location}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block">अनुमानित लाभ</span>
                  <span className="font-semibold text-emerald-400 text-[11px]">{selectedCscSlip.estimatedDirectBenefit}</span>
                </div>
              </div>

              {/* Actions at CSC */}
              <div>
                <p className="font-semibold text-blue-300 uppercase tracking-wider text-[10px] mb-1.5 flex items-center gap-1">
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span>जन सेवा केंद्र पर करवाने योग्य कार्य (Actions):</span>
                </p>
                <ul className="space-y-1 text-slate-300">
                  {selectedCscSlip.actions.map((act, i) => (
                    <li key={i} className="flex items-start gap-1.5 p-1.5 rounded-lg bg-black/40 border border-white/5">
                      <span className="w-4 h-4 rounded-full bg-blue-600/30 text-blue-300 flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span className="text-[11px] leading-snug">{act}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Documents to Carry */}
              <div>
                <p className="font-semibold text-slate-300 uppercase tracking-wider text-[10px] mb-1.5 flex items-center gap-1">
                  <FolderCheck className="w-3 h-3 text-amber-400" />
                  <span>साथ ले जाने वाले जरूरी कागजात (Documents):</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {selectedCscSlip.documentsToCarry.map((doc, i) => (
                    <div key={i} className="flex items-center gap-1.5 p-1.5 rounded-lg bg-black/40 border border-white/5 text-[11px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span className="truncate">{doc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions: WhatsApp Copy & Print */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.print();
                  }
                }}
                className="h-8 px-3 text-xs bg-white/5 border-white/10 hover:bg-white/10 text-slate-200"
              >
                <span>🖨️ प्रिंट / PDF</span>
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const shareText = `*CivixAI जन सेवा केंद्र (CSC) आवेदन पर्ची*\nटोकन: ${selectedCscSlip.tokenNumber}\nस्थान: ${selectedCscSlip.location}\n\n*जरूरी कार्य:*\n${selectedCscSlip.actions.map((a, i) => `${i + 1}. ${a}`).join('\n')}\n\n*जरूरी दस्तावेज:*\n${selectedCscSlip.documentsToCarry.map(d => `• ${d}`).join('\n')}\n\n*अनुमानित लाभ:* ${selectedCscSlip.estimatedDirectBenefit}`;
                  navigator.clipboard.writeText(shareText);
                  setCopiedSlip(true);
                  setTimeout(() => setCopiedSlip(false), 2500);
                }}
                className="h-8 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold gap-1.5"
              >
                {copiedSlip ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>कॉपी हो गया!</span>
                  </>
                ) : (
                  <>
                    <span>📱 WhatsApp हेतु कॉपी करें</span>
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
