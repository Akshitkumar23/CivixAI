'use client';

import { useState, useRef, useEffect } from 'react';
import { Bot, Send, User, Loader2, Sparkles, X, CheckCircle2, ExternalLink, FileText, Building2, Mic, FolderCheck, ShieldCheck, Info, HelpCircle, RotateCcw, Check, ClipboardList, ChevronDown, ChevronUp, Layers, Pencil } from 'lucide-react';
import { getChatbotResponse } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ReadAloudButton } from '@/components/voice/ReadAloudButton';
import { WisprFlowGuideModal } from '@/components/voice/WisprFlowGuideModal';
import { extractLivePreviewPills, useSpeechDictation } from '@/lib/voice-preview';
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
import { useRouter } from 'next/navigation';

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
  requiresProfileConfirmation?: boolean;
  confirmationQuery?: string;
  proposedProfile?: Record<string, any>;
  cscSlip?: CscSlipData;
  voiceSummary?: string;
};

type ChatLanguage = 'en' | 'hinglish' | 'hi';
type DeclaredInputRoute = 'wispr-flow' | 'browser-mic' | 'keyboard';

const INPUT_ROUTE_STORAGE_KEY = 'civix_declared_input_route';

function toApiInputRoute(route: DeclaredInputRoute): 'wispr_flow' | 'browser_mic' | 'keyboard' {
  if (route === 'wispr-flow') return 'wispr_flow';
  if (route === 'browser-mic') return 'browser_mic';
  return 'keyboard';
}

const EDITABLE_FORM_FIELDS = new Set([
  'state',
  'district',
  'occupation',
  'age',
  'landSize',
  'landOwnership',
  'crop',
  'existingBenefits',
  'isBPL',
]);

const INDIAN_STATE_SUGGESTIONS = [
  'Uttar Pradesh',
  'Maharashtra',
  'Bihar',
  'Madhya Pradesh',
  'Rajasthan',
  'Delhi',
  'Gujarat',
  'Karnataka',
  'Tamil Nadu',
  'West Bengal',
  'Punjab',
  'Haryana',
  'Uttarakhand',
];

const WAVEFORM_BARS = [
  { delay: 0, peak: 0.75 },
  { delay: 0.12, peak: 1 },
  { delay: 0.24, peak: 0.6 },
  { delay: 0.08, peak: 0.95 },
  { delay: 0.18, peak: 0.7 },
];

const UP_DISTRICT_SUGGESTIONS = [
  'Agra',
  'Aligarh',
  'Ayodhya',
  'Bareilly',
  'Bijnor',
  'Etawah',
  'Ghaziabad',
  'Gorakhpur',
  'Hathras',
  'Jhansi',
  'Kanpur',
  'Lucknow',
  'Mathura',
  'Meerut',
  'Moradabad',
  'Muzaffarnagar',
  'Noida',
  'Prayagraj',
  'Rampur',
  'Saharanpur',
  'Shamli',
  'Varanasi',
];

const PERSONAS = [
  {
    id: 'farmer',
    emoji: '🌾',
    title: 'Farmer / Agriculture',
    desc: 'PM-KISAN, PMFBY, KDKY Insurance',
    profilePatch: { occupation: 'farmer', state: 'Uttar Pradesh' },
    greeting: `Hello! 🌾 You selected **Farmer / Agriculture**.\n\nPlease describe your requirement with Wispr Flow or the Speak button:\n• How many acres of land do you cultivate?\n• What is your main crop (e.g. Sugarcane, Wheat, Paddy)?\n• Is your PM-KISAN installment active or stalled?`,
    chips: [
      '2 Acres land, Sugarcane cultivation',
      'PM-KISAN e-KYC stalled',
      'Crop loss / pest damage report',
      'Kisan Credit Card (KCC) limit',
    ],
    placeholder: 'Say: "I have 2 acres of land in Bijnor and cultivate sugarcane..."',
    hinglish: {
      greeting: `Namaste! 🌾 Aapne **Farmer / Agriculture** chuna hai.\n\nKripya Wispr Flow ya Speak button se apni jankari batayein:\n• Aapke paas kitne acre zameen hai?\n• Aapki mukhya fasal kaun si hai (jaise Ganna, Gehu, Dhan)?\n• Kya aapki PM-KISAN kist aa rahi hai ya ruk gayi hai?`,
      chips: [
        '2 Acre zameen, Ganna (Sugarcane) ki kheti',
        'PM-KISAN e-KYC pending / kist ruk gayi',
        'Fasal nuksan / keeda lagne ki report',
        'Kisan Credit Card (KCC) limit',
      ],
      placeholder: 'Bolein: "Mere paas Bijnor mein 2 acre zameen hai aur main ganna ugata hoon..."',
    },
    hi: {
      greeting: `नमस्ते! 🌾 आपने **किसान / कृषि (Farmer / Agriculture)** चुना है।\n\nकृपया Wispr Flow या Speak बटन से अपनी जानकारी बताएं:\n• आपके पास कितने एकड़ ज़मीन है?\n• आपकी मुख्य फसल कौन सी है (जैसे गन्ना, गेहूँ, धान)?\n• क्या आपकी PM-किसान किस्त आ रही है या रुक गई है?`,
      chips: [
        '2 एकड़ ज़मीन, गन्ना की खेती',
        'PM-किसान e-KYC पेंडिंग / किस्त रुक गई',
        'फसल नुकसान / कीड़ा लगने की रिपोर्ट',
        'किसान क्रेडिट कार्ड (KCC) लिमिट',
      ],
      placeholder: 'बोलें: "मेरे पास बिजनौर में 2 एकड़ ज़मीन है और मैं गन्ना उगाता हूँ..."',
    },
  },
  {
    id: 'student',
    emoji: '🎓',
    title: 'Student / Scholar',
    desc: 'Scholarships, Free Device Scheme',
    profilePatch: { occupation: 'student', state: 'Uttar Pradesh' },
    greeting: `Hello! 🎓 You selected **Student / Scholar**.\n\nPlease share your education details:\n• Which course are you currently enrolled in (10th/12th/ITI/College)?\n• Is your family income under ₹2.5 Lakh per year?`,
    chips: [
      'UP Post-Matric Scholarship & Fee Reimbursement',
      'DigiShakti Free Smartphone / Tablet',
      'National Scholarship Portal (NSP)',
    ],
    placeholder: 'Say: "I am an ITI student and need scholarship and free tablet..."',
    hinglish: {
      greeting: `Namaste! 🎓 Aapne **Student / Scholar** chuna hai.\n\nKripya apni padhai ki jankari batayein:\n• Aap abhi kaun sa course kar rahe hain (10th/12th/ITI/College)?\n• Kya aapke parivar ki salana aay ₹2.5 Lakh se kam hai?`,
      chips: [
        'UP Post-Matric Scholarship aur Fee Reimbursement',
        'DigiShakti Free Smartphone / Tablet',
        'National Scholarship Portal (NSP)',
      ],
      placeholder: 'Bolein: "Main ITI student hoon aur mujhe scholarship aur free tablet chahiye..."',
    },
    hi: {
      greeting: `नमस्ते! 🎓 आपने **छात्र / छात्रवृत्ति (Student / Scholar)** चुना है।\n\nकृपया अपनी पढ़ाई की जानकारी बताएं:\n• आप अभी कौन सा कोर्स कर रहे हैं (10वीं/12वीं/ITI/कॉलेज)?\n• क्या आपके परिवार की सालाना आय ₹2.5 लाख से कम है?`,
      chips: [
        'UP पोस्ट-मैट्रिक छात्रवृत्ति (Scholarship) व शुल्क प्रतिपूर्ति',
        'डिजीशक्ति फ्री स्मार्टफोन / टैबलेट योजना',
        'नेशनल स्कॉलरशिप पोर्टल (NSP)',
      ],
      placeholder: 'बोलें: "मैं ITI का छात्र हूँ और मुझे छात्रवृत्ति व फ्री टैबलेट चाहिए..."',
    },
  },
  {
    id: 'senior',
    emoji: '👵',
    title: 'Senior Citizen (60+)',
    desc: 'Old Age Pension, Ayushman Card',
    profilePatch: { age: 62, occupation: 'retired', state: 'Uttar Pradesh' },
    greeting: `Hello! 👵 You selected **Senior Citizen Welfare**.\n\nPlease share:\n• What is your age (e.g. 60+)?\n• Do you hold a BPL / Antyodaya ration card?`,
    chips: [
      'UP Old Age Pension (₹1,000/month)',
      'Ayushman Bharat (₹5 Lakh Medical Cover)',
      'Rashtriya Vayoshri Yojana (Assistive Devices)',
    ],
    placeholder: 'Say: "I am 64 years old with a BPL card and need pension..."',
    hinglish: {
      greeting: `Namaste! 👵 Aapne **Senior Citizen Welfare** chuna hai.\n\nKripya batayein:\n• Aapki umra (age) kitni hai (jaise 60+)?\n• Kya aapke paas BPL / Antyodaya ration card hai?`,
      chips: [
        'UP Vridhavastha Pension (₹1,000/mahina)',
        'Ayushman Bharat Card (₹5 Lakh ilaj)',
        'Rashtriya Vayoshri Yojana (Sahayak Upkaran)',
      ],
      placeholder: 'Bolein: "Meri umra 64 saal hai, BPL ration card hai aur pension chahiye..."',
    },
    hi: {
      greeting: `नमस्ते! 👵 आपने **वरिष्ठ नागरिक कल्याण (60+)** चुना है।\n\nकृपया बताएं:\n• आपकी उम्र कितनी है (जैसे 60+ वर्ष)?\n• क्या आपके पास BPL / अंत्योदय राशन कार्ड है?`,
      chips: [
        'UP वृद्धावस्था पेंशन (₹1,000/माह)',
        'आयुष्मान भारत कार्ड (₹5 लाख मुफ्त इलाज)',
        'राष्ट्रीय वयोश्री योजना (सहायक उपकरण)',
      ],
      placeholder: 'बोलें: "मेरी उम्र 64 साल है, BPL राशन कार्ड है और मुझे पेंशन चाहिए..."',
    },
  },
  {
    id: 'business',
    emoji: '🏪',
    title: 'Retail / Small Business',
    desc: 'PM SVANidhi, Mudra Loan',
    profilePatch: { occupation: 'business', state: 'Uttar Pradesh' },
    greeting: `Hello! 🏪 You selected **Retail / Small Business**.\n\nPlease share:\n• What type of business or shop do you operate?\n• How much working capital loan do you need (e.g. ₹10k - ₹50k)?`,
    chips: [
      'Kirana / Retail shopkeeper',
      'PM SVANidhi ₹50,000 Loan',
      'Pradhan Mantri Mudra Loan',
      'UP CM-YUVA Entrepreneurship Loan',
    ],
    placeholder: 'Say: "I have a small retail store and need working capital..."',
    hinglish: {
      greeting: `Namaste! 🏪 Aapne **Retail / Small Business** chuna hai.\n\nKripya batayein:\n• Aap kis tarah ki dukan ya vyapar chalate hain?\n• Aapko vyapar ke liye kitna loan chahiye (jaise ₹10,000 - ₹50,000)?`,
      chips: [
        'Kirana / Chhoti Dukan (Retail shop)',
        'PM SVANidhi ₹50,000 Loan',
        'Pradhan Mantri Mudra Loan',
        'UP CM-YUVA Rozgar Loan',
      ],
      placeholder: 'Bolein: "Meri ek chhoti dukan hai aur mujhe vyapar ke liye loan chahiye..."',
    },
    hi: {
      greeting: `नमस्ते! 🏪 आपने **छोटा व्यापार / दुकान (Retail / MSME)** चुना है।\n\nकृपया बताएं:\n• आप किस प्रकार की दुकान या व्यापार चलाते हैं?\n• आपको कार्यशील पूंजी (loan) कितने की आवश्यकता है (जैसे ₹10,000 - ₹50,000)?`,
      chips: [
        'किराना / छोटी दुकान (Retail shop)',
        'PM स्वनिधि ₹50,000 लोन',
        'प्रधानमंत्री मुद्रा लोन (Mudra Loan)',
        'UP CM-YUVA उद्यमिता लोन',
      ],
      placeholder: 'बोलें: "मेरी एक छोटी दुकान है और मुझे व्यापार बढ़ाने के लिए लोन चाहिए..."',
    },
  },
  {
    id: 'woman',
    emoji: '👩',
    title: 'Women Welfare / SHG',
    desc: 'Kanya Sumangala, Destitute Pension',
    profilePatch: { gender: 'female', state: 'Uttar Pradesh' },
    greeting: `Hello! 👩 You selected **Women Welfare & SHG**.\n\nPlease share:\n• Are you seeking Kanya Sumangala for a girl child or Destitute Women Pension?\n• Are you interested in Women Self-Help Group (SHG) credit support or sewing machines?`,
    chips: [
      'Kanya Sumangala Yojana for Girl Child',
      'UP Destitute Women (Widow) Pension',
      'Women Self-Help Group (SHG) Support',
    ],
    placeholder: 'Say: "I need educational grant assistance for my daughter..."',
    hinglish: {
      greeting: `Namaste! 👩 Aapne **Women Welfare & SHG** chuna hai.\n\nKripya batayein:\n• Kya aap beti ke liye Kanya Sumangala Yojana ya Vidhwa Pension dhundh rahi hain?\n• Kya aap Mahila Swayam Sahayata Samuh (SHG) ya silai machine sahayata chahti hain?`,
      chips: [
        'Beti ke liye Kanya Sumangala Yojana',
        'UP Nirashrit Mahila (Vidhwa) Pension',
        'Mahila Swayam Sahayata Samuh (SHG) Sahayata',
      ],
      placeholder: 'Bolein: "Mujhe apni beti ki padhai ke liye Kanya Sumangala sahayata chahiye..."',
    },
    hi: {
      greeting: `नमस्ते! 👩 आपने **महिला कल्याण / स्वयं सहायता समूह** चुना है।\n\nकृपया बताएं:\n• क्या आप बेटी के लिए कन्या सुमंगला योजना या निराश्रित महिला (विधवा) पेंशन खोज रही हैं?\n• क्या आप महिला स्वयं सहायता समूह (SHG) ऋण सहायता या सिलाई मशीन योजना चाहती हैं?`,
      chips: [
        'बेटी के लिए कन्या सुमंगला योजना',
        'UP निराश्रित महिला (विधवा) पेंशन',
        'महिला स्वयं सहायता समूह (SHG) सहायता',
      ],
      placeholder: 'बोलें: "मुझे अपनी बेटी की पढ़ाई के लिए कन्या सुमंगला योजना की मदद चाहिए..."',
    },
  },
  {
    id: 'youth',
    emoji: '💼',
    title: 'Youth / Employment',
    desc: 'PMKVY, Skill Training, ODOP',
    profilePatch: { state: 'Uttar Pradesh', occupation: 'unemployed' },
    greeting: `Hello! 💼 You selected **Youth / Employment Search**.\n\nPlease share:\n• What is your highest qualification (10th/12th/Graduate/ITI)?\n• Are you looking for free skill training (PMKVY) or toolkits / self-employment loans?`,
    chips: [
      'PMKVY Free Skill Certification',
      'PM Vishwakarma Toolkit & Concessional Loan',
      'One District One Product (ODOP) UP',
    ],
    placeholder: 'Say: "I completed 12th grade and need free vocational training..."',
    hinglish: {
      greeting: `Namaste! 💼 Aapne **Youth / Employment** chuna hai.\n\nKripya batayein:\n• Aapki padhai kahan tak hui hai (10th/12th/Graduate/ITI)?\n• Kya aap free skill training (PMKVY) ya toolkit / swarozgar loan chahte hain?`,
      chips: [
        'PMKVY Free Skill Training Certificate',
        'PM Vishwakarma Toolkit aur Sasta Loan',
        'One District One Product (ODOP) UP',
      ],
      placeholder: 'Bolein: "Maine 12th pass ki hai aur mujhe free skill training chahiye..."',
    },
    hi: {
      greeting: `नमस्ते! 💼 आपने **युवा / रोजगार (Youth / Employment)** चुना है।\n\nकृपया बताएं:\n• आपकी उच्चतम योग्यता क्या है (10वीं/12वीं/स्नातक/ITI)?\n• क्या आप मुफ्त कौशल प्रशिक्षण (PMKVY) या टूलकिट / स्वरोजगार लोन चाहते हैं?`,
      chips: [
        'PMKVY मुफ्त कौशल प्रशिक्षण प्रमाणपत्र',
        'PM विश्वकर्मा टूलकिट व सस्ता लोन',
        'एक जिला एक उत्पाद (ODOP) उत्तर प्रदेश',
      ],
      placeholder: 'बोलें: "मैंने 12वीं पास की है और मुझे मुफ्त कौशल प्रशिक्षण चाहिए..."',
    },
  },
];

function getPersonaLocalized(persona: (typeof PERSONAS)[number], language: ChatLanguage) {
  if (language === 'hinglish') return persona.hinglish;
  if (language === 'hi') return persona.hi;
  return {
    greeting: persona.greeting,
    chips: persona.chips,
    placeholder: persona.placeholder,
  };
}

export default function Chatbot({ context }: { context?: any[] }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState<ChatLanguage>('en');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<Record<string, any>>({});
  const [selectedPersonaId, setSelectedPersonaId] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [profileDirty, setProfileDirty] = useState(false);
  const [showMobileForm, setShowMobileForm] = useState(false);
  const [expandedSchemes, setExpandedSchemes] = useState<Record<string, boolean>>({});
  const [comparedSchemes, setComparedSchemes] = useState<DetailedSchemeRecommendation[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [selectedCscSlip, setSelectedCscSlip] = useState<CscSlipData | null>(null);
  const [savedSlips, setSavedSlips] = useState<CscSlipData[]>([]);
  const [copiedSlip, setCopiedSlip] = useState(false);
  const [declaredInputRoute, setDeclaredInputRoute] = useState<DeclaredInputRoute>('wispr-flow');
  const cancelEditRef = useRef(false);
  const sendQueryRef = useRef<(query: string) => Promise<void>>(async () => {});
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    isListening,
    micError,
    clearMicError,
    toggleListening,
    stopListening,
  } = useSpeechDictation({
    lang: language === 'en' ? 'en-IN' : 'hi-IN',
    value: input,
    onChange: setInput,
    enableShortcut: isOpen,
  });

  const previewPills = extractLivePreviewPills(input);

  const toggleScheme = (schemeId: string) => {
    setExpandedSchemes((prev) => ({
      ...prev,
      [schemeId]: !prev[schemeId],
    }));
  };

  const toggleCompareScheme = (scheme: DetailedSchemeRecommendation) => {
    setComparedSchemes((prev) => {
      if (prev.some((s) => s.id === scheme.id)) {
        return prev.filter((s) => s.id !== scheme.id);
      }
      if (prev.length >= 3) return prev;
      return [...prev, scheme];
    });
  };

  const getSchemeStatusBadgeClass = (status: DetailedSchemeRecommendation['status']) =>
    status === 'MATCHES_KNOWN_RULES'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px] px-2 py-0.5'
      : status === 'POSSIBLE_MATCH'
      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px] px-2 py-0.5'
      : 'bg-slate-500/20 text-slate-300 border-slate-500/30 text-[10px] px-2 py-0.5';

  const saveCscSlip = (slip: CscSlipData) => {
    setSavedSlips((prev) => {
      const next = [slip, ...prev.filter((s) => s.tokenNumber !== slip.tokenNumber)].slice(0, 5);
      try {
        localStorage.setItem('civix_saved_csc_slips', JSON.stringify(next));
      } catch {
        // Ignore storage quota or privacy mode errors
      }
      return next;
    });
  };

  // Load saved CSC token slips from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem('civix_saved_csc_slips');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter(
          (item): item is CscSlipData =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.tokenNumber === 'string' &&
            Array.isArray(item.actions) &&
            Array.isArray(item.documentsToCarry)
        );
        if (valid.length > 0) {
          setSavedSlips(valid.slice(0, 5));
        }
      }
    } catch {
      // Ignore malformed or inaccessible localStorage data
    }
  }, []);

  // Flow writes into focused inputs, so a webpage cannot reliably detect whether
  // it is installed or currently active. This is a citizen-declared route only.
  useEffect(() => {
    try {
      const savedRoute = localStorage.getItem(INPUT_ROUTE_STORAGE_KEY);
      if (savedRoute === 'wispr-flow' || savedRoute === 'browser-mic' || savedRoute === 'keyboard') {
        setDeclaredInputRoute(savedRoute);
      }
    } catch {
      // Private browsing or restricted storage should not block discovery.
    }
  }, []);

  const selectInputRoute = (route: DeclaredInputRoute) => {
    setDeclaredInputRoute(route);
    try {
      localStorage.setItem(INPUT_ROUTE_STORAGE_KEY, route);
    } catch {
      // Route preference is non-essential session metadata.
    }
    setTimeout(() => textareaRef.current?.focus(), 0);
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

  // Escape key cancels active inline edit first, otherwise closes full-screen modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        if (editingField) {
          cancelEditRef.current = true;
          setEditingField(null);
          return;
        }
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, editingField]);

  // Handle external voice query dispatch
  useEffect(() => {
    const handleVoiceEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ query: string; inputRoute?: DeclaredInputRoute }>;
      if (customEvent.detail?.query) {
        if (customEvent.detail.inputRoute) {
          selectInputRoute(customEvent.detail.inputRoute);
        }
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
  }, [selectInputRoute]);

  // Stop active dictation if the modal is closed
  useEffect(() => {
    if (!isOpen && isListening) {
      stopListening();
    }
  }, [isOpen, isListening, stopListening]);

  // The browser mic has an Alt+M shortcut in addition to its visible fallback button.
  // When it is active, its self-declared route should remain truthful.
  useEffect(() => {
    if (isListening && declaredInputRoute !== 'browser-mic') {
      selectInputRoute('browser-mic');
    }
  }, [isListening, declaredInputRoute, selectInputRoute]);

  const fetchBotMessage = async (
    queryText: string,
    profileOverride?: Record<string, any>,
    confirmVoiceProfile = false
  ): Promise<{ message: Message; rateLimited?: boolean }> => {
    const history = messages.map((m) => ({ role: m.role, text: m.text }));
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: queryText,
        context,
        currentProfile: profileOverride ?? userProfile,
        conversationHistory: history,
        lang: language,
        inputRoute: declaredInputRoute,
        inputRouteDeclaredByCitizen: true,
        requireProfileConfirmation: true,
        confirmVoiceProfile,
      }),
    });

    let botResponse: any;

    if (res.ok) {
      botResponse = await res.json();
    } else if (res.status === 429) {
      return {
        rateLimited: true,
        message: {
          id: Date.now() + 1,
          role: 'bot',
          text: 'थोड़ा इंतज़ार करें — बहुत ज़्यादा अनुरोध हो गए हैं। एक मिनट बाद फिर भेजें।',
        },
      };
    } else {
      const contextStr = context ? JSON.stringify(context) : '[]';
      botResponse = await getChatbotResponse(queryText, contextStr, userProfile, history);
    }

    const text = typeof botResponse === 'string' ? botResponse : botResponse?.answer;
    const redirectUrl = typeof botResponse === 'object' && botResponse !== null ? botResponse.redirectUrl : undefined;
    const missingInfo = typeof botResponse === 'object' && botResponse !== null ? botResponse.missingInfo : undefined;

    if (botResponse && typeof botResponse === 'object' && botResponse.updatedProfile && !botResponse.requiresProfileConfirmation) {
      setUserProfile((prev) => ({ ...prev, ...botResponse.updatedProfile }));
    }

    if (botResponse && typeof botResponse === 'object' && botResponse.cscSlip) {
      saveCscSlip(botResponse.cscSlip as CscSlipData);
    }

    return {
      message: {
        id: Date.now() + 1,
        role: 'bot',
        text: text || 'Here are the matching schemes for your profile:',
        redirectUrl,
        // `/api/chat` is an intake/confirmation service and can contain local
        // heuristic candidates. Do not retain or render those as eligibility
        // results: authoritative cards are only loaded by the session-backed
        // recommendations page after `/api/voice-recommend` succeeds.
        missingInfo,
        suggestionChips: botResponse?.suggestionChips,
        documentChecklist: botResponse?.documentChecklist,
        voiceExtractions: botResponse?.voiceExtractions,
        requiresProfileConfirmation: botResponse?.requiresProfileConfirmation,
        confirmationQuery: botResponse?.confirmationQuery,
        proposedProfile: botResponse?.requiresProfileConfirmation ? botResponse?.updatedProfile : undefined,
        cscSlip: botResponse?.cscSlip,
        voiceSummary: botResponse?.voiceSummary,
      },
    };
  };

  const buildErrorMessage = (isEnglish: boolean): Message => ({
    id: Date.now() + 1,
    role: 'bot',
    text: isEnglish
      ? 'I experienced a temporary connection delay. You can directly browse verified Central & State government schemes using the directory link below.'
      : 'माफ कीजिये, कुछ तकनीकी समस्या आई है। आप नीचे दिए गए लिंक से सभी प्रमाणित सरकारी योजनाएं देख सकते हैं।',
    redirectUrl: '/programmes',
  });

  const sendQuery = async (
    queryText: string,
    profileOverride?: Record<string, any>,
    confirmVoiceProfile = false
  ) => {
    if (!queryText.trim()) return;
    const userMessage: Message = { id: Date.now(), role: 'user', text: queryText };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const { message } = await fetchBotMessage(queryText, profileOverride, confirmVoiceProfile);
      setMessages((prev) => [...prev, message]);
    } catch (error: any) {
      console.error('Chat submit error:', error);
      setMessages((prev) => [...prev, buildErrorMessage(/[a-zA-Z]{4,}/.test(queryText))]);
    } finally {
      setIsLoading(false);
    }
  };

  const confirmVoiceProfile = async (message: Message) => {
    if (isLoading || !message.proposedProfile || !message.confirmationQuery) return;
    setIsLoading(true);

    try {
      const response = await fetch('/api/voice-recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: message.proposedProfile,
          input_route: toApiInputRoute(declaredInputRoute),
          input_route_declared_by_citizen: true,
          profile_confirmed: true,
          original_query: message.confirmationQuery,
        }),
      });

      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.session_id) {
        throw new Error(result?.error || 'The verified recommendation service did not return a session.');
      }

      setUserProfile((prev) => ({ ...prev, ...message.proposedProfile }));
      setIsOpen(false);
      router.push(`/recommendations?session_id=${encodeURIComponent(result.session_id)}`);
    } catch (error) {
      console.error('Confirmed voice recommendation failed:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'bot',
          text: 'Your details are still waiting for confirmation. We could not reach the verified recommendation service, so no scheme results were created. Please check your connection and select “Confirm & check” again.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const editVoiceProfile = (message: Message) => {
    if (!message.confirmationQuery) return;
    setInput(message.confirmationQuery);
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const recheckSchemes = async () => {
    if (isLoading) return;
    setIsLoading(true);

    try {
      const { message, rateLimited } = await fetchBotMessage('Re-evaluate schemes for my updated profile');
      setMessages((prev) => [...prev, message]);
      if (!rateLimited) {
        setProfileDirty(false);
      }
    } catch (error: any) {
      console.error('Scheme re-evaluation error:', error);
      setMessages((prev) => [...prev, buildErrorMessage(language === 'en')]);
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
    if (isListening) stopListening();
    await sendQuery(input);
  };

  const handleSelectPersona = (persona: (typeof PERSONAS)[number]) => {
    setUserProfile((prev) => ({ ...prev, ...persona.profilePatch }));
    setSelectedPersonaId(persona.id);
    const localized = getPersonaLocalized(persona, language);

    const userMessageText = language === 'en'
      ? `${persona.emoji} I am a ${persona.title}.`
      : language === 'hinglish'
      ? `${persona.emoji} Main ek ${persona.title} hoon.`
      : `${persona.emoji} मैं ${persona.title} हूँ।`;

    const userMessage: Message = {
      id: Date.now(),
      role: 'user',
      text: userMessageText,
    };

    const botMessage: Message = {
      id: Date.now() + 1,
      role: 'bot',
      text: localized.greeting,
      suggestionChips: localized.chips,
    };

    setMessages([userMessage, botMessage]);
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 150);
  };

  // Handle floating Wispr Flow launcher click
  const handleWisprLauncherClick = () => {
    setIsOpen(true);
    if (messages.length === 0) {
      } else {
      }
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 150);
  };

  // Dynamic Eligibility Form Fields derived strictly from live speech, chat, or user edits
  const formFields = [
    {
      id: 'state',
      label: 'State',
      value: userProfile.state || 'Not set',
      isFilled: Boolean(userProfile.state),
      badge: userProfile.state ? '✓' : 'Select',
    },
    {
      id: 'district',
      label: 'District',
      value: userProfile.district || 'Not set',
      isFilled: Boolean(userProfile.district),
      badge: userProfile.district ? '✓' : 'Edit',
    },
    {
      id: 'occupation',
      label: 'Category',
      value: userProfile.occupation ? (
        userProfile.occupation === 'farmer' ? '🌾 Farmer' :
        userProfile.occupation === 'student' ? '🎓 Student' :
        userProfile.occupation === 'business' || userProfile.occupation === 'vendor' ? '🏪 MSME' :
        userProfile.occupation === 'retired' ? '👵 Senior (60+)' :
        userProfile.occupation === 'unemployed' ? '💼 Youth' :
        userProfile.occupation
      ) : 'Not set',
      isFilled: Boolean(userProfile.occupation),
      badge: userProfile.occupation ? '✓' : 'Select',
    },
    {
      id: 'age',
      label: 'Age',
      value: userProfile.age ? `${userProfile.age} yrs` : 'Not set',
      isFilled: Boolean(userProfile.age),
      badge: userProfile.age ? '✓' : 'Edit',
    },
    ...(userProfile.occupation === 'farmer' || (!userProfile.occupation && (userProfile.hasLand || userProfile.landSize !== undefined)) ? [
      {
        id: 'landSize',
        label: 'Agricultural Landholding',
        value: userProfile.landAcres ? `${userProfile.landAcres} Acres (~${userProfile.landSize} Ha)` : userProfile.landSize !== undefined ? `${userProfile.landSize} ${userProfile.landUnit || 'Ha'}` : 'Confirmation Needed',
        isFilled: userProfile.landSize !== undefined,
        badge: userProfile.landSize !== undefined ? '✓ Confirmed' : '⏳ Speak (Acres)',
      },
      {
        id: 'landOwnership',
        label: 'Land Ownership',
        value: userProfile.landOwnership === 'self_owned' ? 'Self-Owned' :
               userProfile.landOwnership === 'tenant' || userProfile.landOwnership === 'leased' ? 'Tenant / Leased' :
               userProfile.landOwnership === 'sharecropping' ? 'Sharecropping' : 'Confirmation Needed',
        isFilled: Boolean(userProfile.landOwnership),
        badge: userProfile.landOwnership ? '✓ Confirmed' : '⏳ Speak (Ownership)',
      },
      {
        id: 'crop',
        label: 'Primary Crop',
        value: userProfile.crop ? (
          userProfile.crop === 'sugarcane' ? 'Sugarcane' :
          userProfile.crop === 'wheat' ? 'Wheat' :
          userProfile.crop === 'paddy' ? 'Paddy / Rice' :
          userProfile.crop === 'pulses/oilseeds' ? 'Pulses / Oilseeds' : userProfile.crop
        ) : 'General Crops',
        isFilled: Boolean(userProfile.crop),
        badge: userProfile.crop ? '✓ Confirmed' : '⏳ Speak (Crop)',
      },
      {
        id: 'existingBenefits',
        label: 'Prior Benefit (PM-KISAN)',
        value: userProfile.hasPmKisanStalled
          ? '⚠️ e-KYC Pending (Installment Stalled)'
          : userProfile.existingBenefits?.includes('PM-KISAN')
          ? 'Yes, Active Beneficiary'
          : userProfile.hasPmKisan === false
          ? 'Not Receiving (New Eligible)'
          : 'Confirmation Needed',
        isFilled: Boolean(userProfile.hasPmKisanStalled || userProfile.existingBenefits?.includes('PM-KISAN') || userProfile.hasPmKisan === false),
        badge: userProfile.hasPmKisanStalled
          ? '⚠️ e-KYC Required'
          : (userProfile.existingBenefits?.includes('PM-KISAN') || userProfile.hasPmKisan === false)
          ? '✓ Confirmed'
          : '⏳ Speak (Yes / No)',
      },
      ...(userProfile.cropDistress ? [{
        id: 'cropDistress',
        label: 'Crop Distress',
        value: 'Pest Infestation Reported',
        isFilled: true,
        badge: '✓ PMFBY Eligible',
      }] : []),
      ...(userProfile.dependentStudent ? [{
        id: 'dependentStudent',
        label: 'Family Dependent',
        value: `Son (${userProfile.dependentStudent.course} Student)`,
        isFilled: true,
        badge: '✓ Scholarship Eligible',
      }] : []),
    ] : userProfile.occupation === 'student' ? [
      {
        id: 'educationLevel',
        label: 'Education / Course',
        value: userProfile.educationLevel || 'College / Technical Education',
        isFilled: true,
        badge: '✓ Confirmed',
      },
      {
        id: 'annualIncome',
        label: 'Annual Family Income',
        value: userProfile.annualIncome ? `₹${userProfile.annualIncome.toLocaleString('en-IN')}` : '< ₹2.5 Lakh (Valid Range)',
        isFilled: Boolean(userProfile.annualIncome),
        badge: userProfile.annualIncome ? '✓ Confirmed' : '⏳ Bracket Valid',
      },
    ] : userProfile.age >= 60 || userProfile.occupation === 'retired' ? [
      {
        id: 'seniorStatus',
        label: 'Senior Citizen Status',
        value: '60+ Years (Senior Citizen)',
        isFilled: true,
        badge: '✓ Confirmed',
      },
      {
        id: 'isBPL',
        label: 'Ration / BPL Card',
        value: userProfile.isBPL === true ? 'Yes (BPL / Antyodaya)' : userProfile.isBPL === false ? 'General (Non-BPL)' : 'General',
        isFilled: userProfile.isBPL !== undefined,
        badge: userProfile.isBPL === true ? '✓ Confirmed' : userProfile.isBPL === false ? '✓ General' : 'For Pension',
      },
    ] : userProfile.occupation === 'business' ? [
      {
        id: 'businessType',
        label: 'Enterprise Type',
        value: 'Retail / Small Shop (Vendor/MSME)',
        isFilled: true,
        badge: '✓ Confirmed',
      },
      {
        id: 'loanRequirement',
        label: 'Loan Requirement',
        value: '₹10,000 - ₹50,000 (PM SVANidhi/Mudra)',
        isFilled: true,
        badge: '✓ Confirmed',
      },
    ] : []),
  ];

  const filledCount = formFields.filter((f) => f.isFilled).length;
  const totalCount = formFields.length;
  const progressPercent = totalCount > 0 ? Math.round((filledCount / totalCount) * 100) : 0;

  // Derive required documents dynamically from matched schemes/checklists (never hardcoded)
  const latestBotWithDocs = [...messages]
    .reverse()
    .find(
      (m) =>
        m.role === 'bot' &&
        ((m.documentChecklist && m.documentChecklist.length > 0) ||
          (m.evaluatedSchemes && m.evaluatedSchemes.length > 0))
    );
  const derivedDocs: Array<{ name: string; detail?: string }> = [];
  const seenDocNames = new Set<string>();
  if (latestBotWithDocs?.documentChecklist) {
    for (const d of latestBotWithDocs.documentChecklist) {
      const key = d.name.toLowerCase();
      if (!seenDocNames.has(key)) {
        seenDocNames.add(key);
        derivedDocs.push({ name: d.name, detail: d.detail });
      }
    }
  }
  if (latestBotWithDocs?.evaluatedSchemes) {
    for (const s of latestBotWithDocs.evaluatedSchemes) {
      for (const docName of s.documentsRequired || []) {
        const key = docName.toLowerCase();
        if (!seenDocNames.has(key)) {
          seenDocNames.add(key);
          derivedDocs.push({ name: docName });
        }
      }
    }
  }

  const activePersona = selectedPersonaId
    ? PERSONAS.find((p) => p.id === selectedPersonaId)
    : undefined;
  const activePlaceholder = activePersona
    ? getPersonaLocalized(activePersona, language).placeholder
    : language === 'hinglish'
    ? '🎙️ Speak button ya Wispr Flow se bolein, ya yahan type karein...'
    : language === 'hi'
    ? '🎙️ Speak बटन या Wispr Flow से बोलें, या यहाँ लिखें...'
    : 'Speak with 🎙️ Speak button or Wispr Flow, or type here...';

  const startEditing = (fieldId: string) => {
    cancelEditRef.current = false;
    setEditingField(fieldId);
  };

  const commitFieldInput = (fieldId: string, rawValue: string) => {
    const trimmed = rawValue.trim();
    let didUpdate = false;
    if (fieldId === 'district') {
      const nextDistrict = trimmed ? (trimmed.charAt(0).toUpperCase() + trimmed.slice(1)).slice(0, 60) : undefined;
      if (nextDistrict !== userProfile.district) {
        setUserProfile((prev) => ({
          ...prev,
          district: nextDistrict,
          state: prev.state || 'Uttar Pradesh',
        }));
        didUpdate = true;
      }
    } else if (fieldId === 'age') {
      if (!trimmed) {
        if (userProfile.age !== undefined) {
          setUserProfile((prev) => ({ ...prev, age: undefined }));
          didUpdate = true;
        }
      } else {
        const parsed = Number(trimmed);
        if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 120 && parsed !== userProfile.age) {
          setUserProfile((prev) => ({ ...prev, age: parsed }));
          didUpdate = true;
        }
      }
    } else if (fieldId === 'landSize') {
      if (!trimmed) {
        if (userProfile.landAcres !== undefined || userProfile.landSize !== undefined) {
          setUserProfile((prev) => ({
            ...prev,
            landAcres: undefined,
            landSize: undefined,
            landUnit: undefined,
          }));
          didUpdate = true;
        }
      } else {
        const acres = parseFloat(trimmed);
        if (Number.isFinite(acres) && acres > 0 && acres <= 10000) {
          const roundedAcres = +acres.toFixed(2);
          const landSize = +(acres * 0.4047).toFixed(2);
          const hasChanged =
            userProfile.landAcres !== undefined
              ? roundedAcres !== userProfile.landAcres
              : userProfile.landSize !== undefined
              ? landSize !== userProfile.landSize
              : true;
          if (hasChanged) {
            setUserProfile((prev) => ({
              ...prev,
              landAcres: roundedAcres,
              landSize,
              landUnit: 'hectare',
              hasLand: true,
            }));
            didUpdate = true;
          }
        }
      }
    }
    if (didUpdate && messages.length > 0) {
      setProfileDirty(true);
    }
    setEditingField(null);
  };

  const updateSelectField = (fieldId: string, val: string) => {
    let didUpdate = false;
    if (fieldId === 'state') {
      setUserProfile((prev) => ({ ...prev, state: val || undefined }));
      didUpdate = true;
    } else if (fieldId === 'occupation') {
      setUserProfile((prev) => ({ ...prev, occupation: val || undefined }));
      didUpdate = true;
    } else if (fieldId === 'landOwnership') {
      setUserProfile((prev) => ({ ...prev, landOwnership: val || undefined }));
      didUpdate = true;
    } else if (fieldId === 'crop') {
      setUserProfile((prev) => ({ ...prev, crop: val || undefined }));
      didUpdate = true;
    } else if (fieldId === 'existingBenefits') {
      didUpdate = true;
      setUserProfile((prev) => {
        const prevBenefits: string[] = Array.isArray(prev.existingBenefits) ? prev.existingBenefits : [];
        const withoutPmKisan = prevBenefits.filter((b) => b !== 'PM-KISAN');
        const prevConfirmed: string[] = Array.isArray(prev.confirmedFields) ? prev.confirmedFields : [];
        const cleanedConfirmed = prevConfirmed.filter(
          (c) =>
            c !== 'existingBenefits.PM-KISAN' &&
            c !== 'existingBenefits.PM-KISAN_NO' &&
            c !== 'existingBenefits.PM-KISAN_STALLED'
        );

        if (val === 'active') {
          return {
            ...prev,
            existingBenefits: [...withoutPmKisan, 'PM-KISAN'],
            hasPmKisan: true,
            hasPmKisanStalled: false,
            pmKisanIssue: undefined,
            confirmedFields: [...cleanedConfirmed, 'existingBenefits.PM-KISAN'],
          };
        }
        if (val === 'stalled') {
          return {
            ...prev,
            existingBenefits: withoutPmKisan,
            hasPmKisan: undefined,
            hasPmKisanStalled: true,
            pmKisanIssue: 'ekyc_pending',
            confirmedFields: [...cleanedConfirmed, 'existingBenefits.PM-KISAN_STALLED'],
          };
        }
        if (val === 'none') {
          return {
            ...prev,
            existingBenefits: withoutPmKisan,
            hasPmKisan: false,
            hasPmKisanStalled: false,
            pmKisanIssue: undefined,
            confirmedFields: [...cleanedConfirmed, 'existingBenefits.PM-KISAN_NO'],
          };
        }
        return {
          ...prev,
          existingBenefits: withoutPmKisan,
          hasPmKisan: undefined,
          hasPmKisanStalled: false,
          pmKisanIssue: undefined,
          confirmedFields: cleanedConfirmed,
        };
      });
    } else if (fieldId === 'isBPL') {
      setUserProfile((prev) => ({
        ...prev,
        isBPL: val === 'yes' ? true : val === 'no' ? false : undefined,
      }));
      didUpdate = true;
    }
    if (didUpdate && messages.length > 0) {
      setProfileDirty(true);
    }
    setEditingField(null);
  };

  const handleInlineInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, fieldId: string) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      cancelEditRef.current = true;
      commitFieldInput(fieldId, e.currentTarget.value);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cancelEditRef.current = true;
      setEditingField(null);
    }
  };

  const handleInlineInputBlur = (e: React.FocusEvent<HTMLInputElement>, fieldId: string) => {
    if (cancelEditRef.current) {
      cancelEditRef.current = false;
      return;
    }
    commitFieldInput(fieldId, e.currentTarget.value);
  };

  const handleInlineSelectKeyDown = (e: React.KeyboardEvent<HTMLSelectElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setEditingField(null);
    }
  };

  const inlineControlClass =
    'mt-1 w-full max-w-[185px] h-7 px-2 py-0.5 text-xs rounded-md bg-[#0b0f1f] border border-blue-500/60 text-white focus:outline-none focus:ring-1 focus:ring-blue-400';

  const renderInlineEditor = (fieldId: string, label: string) => {
    if (fieldId === 'state') {
      return (
        <select
          autoFocus
          aria-label={`Edit ${label}`}
          value={userProfile.state || ''}
          className={inlineControlClass}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => updateSelectField(fieldId, e.target.value)}
          onBlur={() => setEditingField(null)}
          onKeyDown={handleInlineSelectKeyDown}
        >
          <option value="">Not set</option>
          {INDIAN_STATE_SUGGESTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
          {userProfile.state && !INDIAN_STATE_SUGGESTIONS.includes(userProfile.state) && (
            <option value={userProfile.state}>{userProfile.state}</option>
          )}
        </select>
      );
    }
    if (fieldId === 'district') {
      return (
        <input
          type="text"
          list="up-districts-list"
          autoFocus
          aria-label={`Edit ${label}`}
          defaultValue={userProfile.district || ''}
          placeholder="e.g. Bijnor"
          className={inlineControlClass}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => handleInlineInputKeyDown(e, fieldId)}
          onBlur={(e) => handleInlineInputBlur(e, fieldId)}
        />
      );
    }
    if (fieldId === 'age') {
      return (
        <input
          type="number"
          min={1}
          max={120}
          autoFocus
          aria-label={`Edit ${label}`}
          defaultValue={userProfile.age ?? ''}
          placeholder="Age (years)"
          className={inlineControlClass}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => handleInlineInputKeyDown(e, fieldId)}
          onBlur={(e) => handleInlineInputBlur(e, fieldId)}
        />
      );
    }
    if (fieldId === 'landSize') {
      const initialAcres =
        userProfile.landAcres ??
        (userProfile.landSize !== undefined ? +(userProfile.landSize * 2.47105).toFixed(2) : '');
      return (
        <input
          type="number"
          step="0.1"
          min={0.1}
          max={10000}
          autoFocus
          aria-label={`Edit ${label}`}
          defaultValue={initialAcres}
          placeholder="Acres (e.g. 2)"
          className={inlineControlClass}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => handleInlineInputKeyDown(e, fieldId)}
          onBlur={(e) => handleInlineInputBlur(e, fieldId)}
        />
      );
    }
    if (fieldId === 'occupation') {
      const standardOccupations = ['farmer', 'student', 'business', 'retired', 'unemployed'];
      return (
        <select
          autoFocus
          aria-label={`Edit ${label}`}
          value={userProfile.occupation || ''}
          className={inlineControlClass}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => updateSelectField(fieldId, e.target.value)}
          onBlur={() => setEditingField(null)}
          onKeyDown={handleInlineSelectKeyDown}
        >
          <option value="">Select Category</option>
          <option value="farmer">🌾 Farmer (Agriculture)</option>
          <option value="student">🎓 Student / Scholar</option>
          <option value="business">🏪 Retail / MSME</option>
          <option value="retired">👵 Senior Citizen (60+)</option>
          <option value="unemployed">💼 Youth / Unemployed</option>
          {userProfile.occupation && !standardOccupations.includes(userProfile.occupation) && (
            <option value={userProfile.occupation}>{userProfile.occupation}</option>
          )}
        </select>
      );
    }
    if (fieldId === 'landOwnership') {
      return (
        <select
          autoFocus
          aria-label={`Edit ${label}`}
          value={userProfile.landOwnership || ''}
          className={inlineControlClass}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => updateSelectField(fieldId, e.target.value)}
          onBlur={() => setEditingField(null)}
          onKeyDown={handleInlineSelectKeyDown}
        >
          <option value="">Confirmation Needed</option>
          <option value="self_owned">Self-Owned</option>
          <option value="tenant">Tenant / Leased</option>
          {userProfile.landOwnership &&
            userProfile.landOwnership !== 'self_owned' &&
            userProfile.landOwnership !== 'tenant' && (
              <option value={userProfile.landOwnership}>{userProfile.landOwnership}</option>
            )}
        </select>
      );
    }
    if (fieldId === 'crop') {
      const standardCrops = ['sugarcane', 'wheat', 'paddy', 'pulses/oilseeds'];
      return (
        <select
          autoFocus
          aria-label={`Edit ${label}`}
          value={userProfile.crop || ''}
          className={inlineControlClass}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => updateSelectField(fieldId, e.target.value)}
          onBlur={() => setEditingField(null)}
          onKeyDown={handleInlineSelectKeyDown}
        >
          <option value="">General Crops</option>
          <option value="sugarcane">Sugarcane</option>
          <option value="wheat">Wheat</option>
          <option value="paddy">Paddy / Rice</option>
          <option value="pulses/oilseeds">Pulses / Oilseeds</option>
          {userProfile.crop && !standardCrops.includes(userProfile.crop) && (
            <option value={userProfile.crop}>{userProfile.crop}</option>
          )}
        </select>
      );
    }
    if (fieldId === 'existingBenefits') {
      const currentBenefitVal = userProfile.hasPmKisanStalled
        ? 'stalled'
        : userProfile.existingBenefits?.includes('PM-KISAN')
        ? 'active'
        : userProfile.hasPmKisan === false
        ? 'none'
        : '';
      return (
        <select
          autoFocus
          aria-label={`Edit ${label}`}
          value={currentBenefitVal}
          className={inlineControlClass}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => updateSelectField(fieldId, e.target.value)}
          onBlur={() => setEditingField(null)}
          onKeyDown={handleInlineSelectKeyDown}
        >
          <option value="">Confirmation Needed</option>
          <option value="active">Yes, Active Beneficiary</option>
          <option value="stalled">e-KYC Pending (Stalled)</option>
          <option value="none">Not Receiving (New Eligible)</option>
        </select>
      );
    }
    if (fieldId === 'isBPL') {
      const currentBplVal =
        userProfile.isBPL === true ? 'yes' : userProfile.isBPL === false ? 'no' : '';
      return (
        <select
          autoFocus
          aria-label={`Edit ${label}`}
          value={currentBplVal}
          className={inlineControlClass}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => updateSelectField(fieldId, e.target.value)}
          onBlur={() => setEditingField(null)}
          onKeyDown={handleInlineSelectKeyDown}
        >
          <option value="">Select Card Status</option>
          <option value="yes">Yes (BPL / Antyodaya)</option>
          <option value="no">General (Non-BPL)</option>
        </select>
      );
    }
    return null;
  };

  const renderFormFieldCard = (f: (typeof formFields)[number]) => {
    const isEditable = EDITABLE_FORM_FIELDS.has(f.id);
    const isEditing = editingField === f.id;

    return (
      <div
        key={f.id}
        role={isEditable && !isEditing ? 'button' : undefined}
        tabIndex={isEditable && !isEditing ? 0 : undefined}
        aria-label={isEditable && !isEditing ? `Edit ${f.label}` : undefined}
        title={isEditable && !isEditing ? `Click to edit ${f.label}` : undefined}
        onClick={() => {
          if (isEditable && !isEditing) startEditing(f.id);
        }}
        onKeyDown={(e) => {
          if (isEditable && !isEditing && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            startEditing(f.id);
          }
        }}
        className={`group p-2.5 rounded-xl border text-xs transition-all ${
          isEditing
            ? 'border-blue-500/60 bg-blue-950/30 col-span-2'
            : isEditable
            ? f.isFilled
              ? 'bg-emerald-500/[0.06] border-emerald-500/25 hover:border-blue-500/40 hover:bg-white/[0.06] cursor-pointer focus:outline-none focus-visible:border-blue-500/60'
              : 'bg-white/[0.02] border-dashed border-white/15 hover:border-blue-500/40 hover:bg-white/[0.05] cursor-pointer focus:outline-none focus-visible:border-blue-500/60'
            : 'bg-white/[0.03] border-white/10'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5 mb-1">
          <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1 truncate">
            <span className="truncate">{f.label}</span>
            {isEditable && !isEditing && (
              <Pencil className="w-2.5 h-2.5 text-slate-400 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity shrink-0" />
            )}
          </span>
          <span
            className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-md shrink-0 ${
              f.isFilled
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-white/5 text-slate-400'
            }`}
          >
            {f.badge}
          </span>
        </div>
        {isEditing ? (
          renderInlineEditor(f.id, f.label)
        ) : (
          <span
            className={`font-semibold block truncate ${
              f.isFilled ? 'text-white' : 'text-slate-500 italic font-normal'
            }`}
          >
            {f.value}
          </span>
        )}
      </div>
    );
  };

  return (
    <>
      {/* ── PROMINENT FLOATING WISPR FLOW DISCOVERY LAUNCHER (Bottom-Right) ── */}
      <div className="fixed bottom-6 right-4 sm:right-6 z-50">
        <Magnetic>
          <button
            type="button"
            onClick={handleWisprLauncherClick}
            title="Wispr Flow: Speak to discover government schemes"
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
          <header className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-black/60 shrink-0">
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
                    Verified Eligibility
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-400 leading-tight">
                  Official Welfare Schemes & Statutory Eligibility Engine
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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

              {/* Saved CSC Slips History Button */}
              {savedSlips.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedCscSlip(savedSlips[0])}
                  className="h-8 px-2.5 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 text-blue-300 hover:text-white border border-blue-500/30 text-xs font-medium inline-flex items-center gap-1.5 transition-all shrink-0 whitespace-nowrap"
                  title="Open latest saved Jan Seva Kendra (CSC) slip"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-400" />
                  <span>Saved Slips ({savedSlips.length})</span>
                </button>
              )}

              {/* Language Selector Pill Toggle (English | Hinglish | Hindi) */}
              <div className="flex items-center rounded-lg bg-white/5 p-0.5 border border-white/10 text-xs shrink-0">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    language === 'en'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="English (Default)"
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('hinglish')}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    language === 'hinglish'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Hinglish (Conversational Romanized)"
                >
                  Hinglish
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('hi')}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    language === 'hi'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="हिंदी (Devanagari Hindi)"
                >
                  हिंदी
                </button>
              </div>

              {/* Reset Category button */}
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setUserProfile({});
                    setSelectedPersonaId(null);
                    setEditingField(null);
                    setProfileDirty(false);
                    setComparedSchemes([]);
                    setIsCompareOpen(false);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-xs font-medium inline-flex items-center gap-1.5 transition-all"
                  title="Start Over / Clear Chat"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              )}

              {/* Wispr Flow Status Badge */}
              <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-600/10 border border-blue-500/20 text-xs font-medium text-blue-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Wispr Flow-first</span>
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-white text-sm flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-blue-400" />
                    <span>Eligibility Form Reference</span>
                  </h3>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {profileDirty && messages.length > 0 && (
                      <button
                        type="button"
                        onClick={recheckSchemes}
                        disabled={isLoading}
                        className="px-2 py-0.5 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-[10px] font-semibold transition-colors whitespace-nowrap"
                        title="Re-evaluate eligible schemes for your updated profile"
                      >
                        {isLoading ? 'Updating...' : '↻ Update Schemes'}
                      </button>
                    )}
                    <Badge className="bg-blue-600/20 text-blue-300 border-blue-500/30 text-[10px]">
                      {progressPercent}% Complete
                    </Badge>
                  </div>
                </div>
                <p className="text-xs text-slate-400">
                  Dictate with Wispr Flow, Speak, or click any field to edit.
                </p>

                {/* Progress Bar */}
                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden mt-2">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              <datalist id="up-districts-list">
                {UP_DISTRICT_SUGGESTIONS.map((dist) => (
                  <option key={dist} value={dist} />
                ))}
              </datalist>

              {/* Core Demographics Fields (2-Column Compact Grid) */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-400" />
                  <span>Citizen Profile</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {formFields.slice(0, 4).map(renderFormFieldCard)}
                </div>
              </div>

              {/* Sector Specific Fields (Agriculture / Education / Business) */}
              {formFields.length > 4 && (
                <div className="space-y-2 pt-2 border-t border-white/5">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Sector Criteria</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {formFields.slice(4).map(renderFormFieldCard)}
                  </div>
                </div>
              )}

              {/* Dynamic Required Documents (Derived from matched schemes) */}
              <div className="space-y-2 pt-2 border-t border-white/5">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <FolderCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Required Documents {derivedDocs.length > 0 ? `(${derivedDocs.length})` : ''}</span>
                </p>
                {derivedDocs.length > 0 ? (
                  <div className="space-y-1 text-[11px] text-slate-300">
                    {derivedDocs.slice(0, 6).map((doc, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-black/30 border border-white/5">
                        <span className="flex items-center gap-1.5 min-w-0">
                          <FileText className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          <span className="truncate">{doc.name}</span>
                        </span>
                        {doc.detail && (
                          <span className="text-[10px] text-slate-500 shrink-0 truncate max-w-[90px]">{doc.detail}</span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 leading-relaxed p-2.5 rounded-xl bg-white/[0.02] border border-dashed border-white/10">
                    Required documents will appear here automatically once matching schemes are found.
                  </p>
                )}
              </div>
            </aside>

            {/* ── RIGHT COLUMN: CHAT & VOICE DISCOVERY (8 cols on lg+, full width on mobile) ── */}
            <main className="col-span-1 lg:col-span-8 xl:col-span-8 flex flex-col h-full overflow-hidden bg-[#070916]">
              {/* Mobile Collapsible Form Bar */}
              {showMobileForm && (
                <div className="lg:hidden p-3 bg-[#0a0d1f] border-b border-white/10 space-y-2 animate-in slide-in-from-top duration-200 max-h-60 overflow-y-auto">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-1 border-b border-white/5">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <ClipboardList className="w-3.5 h-3.5 text-blue-400" />
                      <span>Eligibility Form ({filledCount}/{totalCount} Complete)</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {profileDirty && messages.length > 0 && (
                        <button
                          type="button"
                          onClick={recheckSchemes}
                          disabled={isLoading}
                          className="px-2 py-0.5 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-[10px] font-semibold transition-colors whitespace-nowrap"
                          title="Re-evaluate eligible schemes for your updated profile"
                        >
                          {isLoading ? 'Updating...' : '↻ Update Schemes'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowMobileForm(false)}
                        className="text-slate-400 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
                        Select Your Category to Begin
                      </h3>
                      <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed mt-0.5">
                        Choose your category below, or speak naturally with <strong>Wispr Flow</strong> or the <strong>Speak</strong> button.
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
                      Or dictate directly in the text box below with <strong>Wispr Flow</strong> or the <strong>Speak</strong> button.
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
                            <span>Wispr Flow Extracted Criteria:</span>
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

                      {message.requiresProfileConfirmation && message.role === 'bot' && (
                        <div className="mb-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-2.5">
                          <p className="text-[11px] font-semibold text-amber-100">
                            Confirm these details before recommendations are calculated.
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={isLoading}
                              onClick={() => void confirmVoiceProfile(message)}
                              className="h-7 bg-emerald-600 px-2.5 text-[11px] hover:bg-emerald-500"
                            >
                              <Check className="mr-1 h-3 w-3" /> Confirm & check
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isLoading}
                              onClick={() => editVoiceProfile(message)}
                              className="h-7 border-amber-300/30 bg-transparent px-2.5 text-[11px] text-amber-100 hover:bg-amber-500/15 hover:text-white"
                            >
                              <Pencil className="mr-1 h-3 w-3" /> Edit details
                            </Button>
                          </div>
                        </div>
                      )}

                      <div className="whitespace-pre-wrap leading-relaxed space-y-1">
                        {message.text.split('\n').map((line, lIdx) => {
                          const parts = line.split(/(\*\*.*?\*\*)/g);
                          return (
                            <p key={lIdx}>
                              {parts.map((part, pIdx) => {
                                if (part.startsWith('**') && part.endsWith('**')) {
                                  return (
                                    <strong key={pIdx} className="font-bold text-white">
                                      {part.slice(2, -2)}
                                    </strong>
                                  );
                                }
                                return <span key={pIdx}>{part}</span>;
                              })}
                            </p>
                          );
                        })}
                      </div>

                      {/* Read Aloud Button */}
                      {message.role === 'bot' && (
                        <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between">
                          <ReadAloudButton text={message.text} lang={language === 'en' ? 'en-IN' : 'hi-IN'} label={language === 'en' ? 'Listen' : language === 'hinglish' ? 'Sunein' : 'बोलकर सुनाएं'} />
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
                              Listen to Audio Summary
                            </span>
                          </div>
                          <ReadAloudButton text={message.voiceSummary} lang={language === 'en' ? 'en-IN' : 'hi-IN'} label={language === 'en' ? 'Listen' : language === 'hinglish' ? 'Sunein' : 'बोलकर सुनाएं'} />
                        </div>
                      )}

                      {/* Verified Evidence-Based Scheme Names (Click to reveal details) */}
                      {message.evaluatedSchemes && message.evaluatedSchemes.length > 0 && (
                        <div className="mt-3 space-y-2 pt-2 border-t border-white/10">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Eligible Government Schemes ({message.evaluatedSchemes.length})</span>
                            </p>
                            <div className="flex items-center gap-2">
                              {comparedSchemes.length >= 2 && (
                                <button
                                  type="button"
                                  onClick={() => setIsCompareOpen(true)}
                                  className="px-2 py-0.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-semibold transition-colors whitespace-nowrap"
                                >
                                  Compare ({comparedSchemes.length})
                                </button>
                              )}
                              <span className="text-[10px] text-slate-400">Click on any scheme name to view verified details</span>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            {message.evaluatedSchemes.map((scheme) => {
                              const isExpanded = Boolean(expandedSchemes[scheme.id]);
                              const isCompared = comparedSchemes.some((s) => s.id === scheme.id);
                              const compareDisabled = !isCompared && comparedSchemes.length >= 3;
                              return (
                                <div
                                  key={scheme.id}
                                  className={`rounded-xl border transition-all duration-200 overflow-hidden ${
                                    isExpanded
                                      ? 'bg-black/60 border-blue-500/40 shadow-lg shadow-blue-500/10'
                                      : 'bg-white/[0.04] border-white/10 hover:border-white/20 hover:bg-white/[0.07]'
                                  }`}
                                >
                                  {/* Clickable Header: Scheme Name + Ministry + Badge + Compare + Expand Icon */}
                                  <div className="w-full p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2 transition-colors">
                                    <button
                                      type="button"
                                      onClick={() => toggleScheme(scheme.id)}
                                      aria-expanded={isExpanded}
                                      className="flex-1 min-w-[160px] text-left flex items-center gap-2.5 focus:outline-none"
                                    >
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
                                    </button>

                                    <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                                      <Badge className={getSchemeStatusBadgeClass(scheme.status)}>
                                        {scheme.statusLabel ||
                                          (scheme.status === 'MATCHES_KNOWN_RULES'
                                            ? '✅ Eligible'
                                            : '⚠️ Match')}
                                      </Badge>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleCompareScheme(scheme);
                                        }}
                                        disabled={compareDisabled}
                                        title={
                                          isCompared
                                            ? 'Remove from comparison'
                                            : compareDisabled
                                            ? 'Maximum 3 schemes can be compared'
                                            : 'Add to comparison'
                                        }
                                        className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold transition-colors whitespace-nowrap ${
                                          isCompared
                                            ? 'bg-blue-600/25 text-blue-200 border-blue-400/50 hover:bg-blue-600/35'
                                            : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed'
                                        }`}
                                      >
                                        {isCompared ? '✓ Comparing' : 'Compare'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => toggleScheme(scheme.id)}
                                        aria-label={isExpanded ? `Collapse ${scheme.name}` : `Expand ${scheme.name}`}
                                        className="w-6 h-6 rounded-md bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400"
                                      >
                                        {isExpanded ? (
                                          <ChevronUp className="w-3.5 h-3.5 text-blue-400" />
                                        ) : (
                                          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                                        )}
                                      </button>
                                    </div>
                                  </div>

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
                                <span>Jan Seva Kendra (CSC) Application Slip Ready</span>
                              </p>
                              <p className="text-[10px] text-slate-300 mt-0.5">
                                Token: <span className="font-mono text-blue-300 font-bold">{message.cscSlip.tokenNumber}</span> • Fast-track application & document checklist
                              </p>
                            </div>
                            <Button
                              size="sm"
                              type="button"
                              onClick={() => setSelectedCscSlip(message.cscSlip!)}
                              className="h-8 px-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg gap-1.5 shadow-md shrink-0"
                            >
                              <span>View Slip / Share</span>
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
                              View Verified Directory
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
          <div className="p-3 border-t border-white/10 bg-[#05050e] space-y-2">
            <div className="rounded-xl border border-blue-500/25 bg-blue-950/25 px-3 py-2 text-[11px] text-blue-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">Flow-first input</p>
                <span className="text-blue-200/75">
                  Selected by you: {declaredInputRoute === 'wispr-flow' ? 'Wispr Flow' : declaredInputRoute === 'browser-mic' ? 'Accessibility mic' : 'Keyboard'}
                </span>
              </div>
              <p className="mt-0.5 leading-relaxed text-blue-100/80">
                Focus the box, then use your Wispr Flow hotkey or bubble. CivixAI cannot detect whether Flow is installed or active.
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => selectInputRoute('wispr-flow')}
                  aria-pressed={declaredInputRoute === 'wispr-flow'}
                  className={`rounded-md px-2 py-1 font-medium transition-colors ${
                    declaredInputRoute === 'wispr-flow'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/5 text-blue-100 hover:bg-white/10'
                  }`}
                >
                  I&apos;m using Wispr Flow
                </button>
                <button
                  type="button"
                  onClick={() => selectInputRoute('browser-mic')}
                  aria-pressed={declaredInputRoute === 'browser-mic'}
                  className={`rounded-md px-2 py-1 font-medium transition-colors ${
                    declaredInputRoute === 'browser-mic'
                      ? 'bg-slate-600 text-white'
                      : 'bg-white/5 text-blue-100 hover:bg-white/10'
                  }`}
                >
                  Accessibility mic fallback
                </button>
                <button
                  type="button"
                  onClick={() => selectInputRoute('keyboard')}
                  aria-pressed={declaredInputRoute === 'keyboard'}
                  className="rounded-md bg-transparent px-2 py-1 font-medium text-blue-100/75 hover:text-white"
                >
                  Keyboard fallback
                </button>
              </div>
            </div>

            {previewPills.length > 0 && (
              <div
                aria-live="polite"
                className="flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-blue-950/35 border border-blue-500/25"
              >
                <span className="text-[10px] font-semibold text-blue-300 inline-flex items-center gap-1 mr-0.5">
                  <Sparkles className="w-3 h-3 text-blue-400" />
                  <span>Live Preview:</span>
                </span>
                {previewPills.map((pill) => (
                  <span
                    key={`${pill.icon}-${pill.label}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-600/15 border border-blue-500/30 text-blue-200 text-[10px] font-medium"
                  >
                    <span>{pill.icon}</span>
                    <span>{pill.label}</span>
                  </span>
                ))}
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
                  placeholder={activePlaceholder}
                  rows={2}
                  className="w-full resize-none bg-transparent text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  autoComplete="off"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/5 text-[11px] text-slate-400">
                  <div className="flex items-center gap-2">
                    {isListening && (
                      <div
                        role="status"
                        aria-live="polite"
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-red-500/15 border border-red-500/30 text-red-300 text-[11px] font-medium"
                      >
                        <span className="inline-flex items-center gap-0.5 h-3.5" aria-hidden="true">
                          {WAVEFORM_BARS.map((bar, idx) => (
                            <motion.span
                              key={idx}
                              className="w-0.5 h-3.5 rounded-full bg-red-400 origin-center"
                              animate={{ scaleY: [0.25, bar.peak, 0.35, bar.peak * 0.85, 0.25] }}
                              transition={{
                                duration: 0.85,
                                repeat: Infinity,
                                ease: 'easeInOut',
                                delay: bar.delay,
                              }}
                            />
                          ))}
                        </span>
                        <span>Listening...</span>
                      </div>
                    )}
                    {input.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setInput('')}
                        className="text-slate-400 hover:text-red-400 inline-flex items-center gap-0.5"
                      >
                        <X className="w-3 h-3" /> Clear
                      </button>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto">
                    {/* Direct Speak / Dictate Button */}
                    <button
                      type="button"
                      onClick={() => {
                        selectInputRoute('browser-mic');
                        toggleListening();
                      }}
                      className={`h-7 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm ${
                        isListening
                          ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-500/30'
                          : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/20 hover:scale-105 active:scale-95'
                      }`}
                      title={isListening ? 'Stop accessibility microphone (Alt+M)' : 'Use browser microphone as an accessibility fallback (Alt+M)'}
                    >
                      <Mic className={`w-3.5 h-3.5 ${isListening ? 'animate-pulse text-white' : 'text-blue-100'}`} />
                      <span>{isListening ? 'Stop' : 'Accessibility mic'}</span>
                    </button>

                    {isListening ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isLoading}
                        onClick={() => {
                          stopListening();
                          if (input.trim()) {
                            void handleSubmit();
                          }
                        }}
                        className="h-7 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold gap-1.5 transition-all shadow-sm"
                      >
                        <span>Stop &amp; Send</span>
                        <Send className="w-3 h-3" />
                      </Button>
                    ) : (
                      <Button
                        type="submit"
                        size="sm"
                        disabled={!input.trim() || isLoading}
                        className="h-7 px-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold gap-1.5 transition-all shadow-sm"
                      >
                        <span>Send</span>
                        <Send className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </form>

            {micError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="leading-snug">{micError}</span>
                </div>
                <button
                  type="button"
                  onClick={clearMicError}
                  aria-label="Dismiss microphone notice"
                  title="Dismiss"
                  className="w-5 h-5 rounded-md hover:bg-amber-500/20 text-amber-300 hover:text-white flex items-center justify-center shrink-0 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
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
                  Official Application Assistance
                </Badge>
                <span className="text-[11px] font-mono font-bold text-slate-300 bg-white/5 px-2 py-0.5 rounded-md border border-white/10">
                  Token No: {selectedCscSlip.tokenNumber}
                </span>
              </div>
              <DialogTitle className="text-base font-bold text-white flex items-center gap-2 mt-1">
                <span>🏛️</span>
                <span>Jan Seva Kendra (CSC) Application Slip</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Present this token slip at any Jan Seva Kendra / CSC for fast-track assisted application.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-2 text-xs">
              {/* Location & Beneficiary */}
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block">Citizen Location</span>
                  <span className="font-semibold text-white">{selectedCscSlip.location}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block">Estimated Direct Benefit</span>
                  <span className="font-semibold text-emerald-400 text-[11px]">{selectedCscSlip.estimatedDirectBenefit}</span>
                </div>
              </div>

              {/* Actions at CSC */}
              <div>
                <p className="font-semibold text-blue-300 uppercase tracking-wider text-[10px] mb-1.5 flex items-center gap-1">
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span>Actions to Complete at CSC:</span>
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
                  <span>Required Documents to Carry:</span>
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
                <span>🖨️ Print / Save PDF</span>
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={async () => {
                  const shareText = `*CivixAI जन सेवा केंद्र (CSC) आवेदन पर्ची*\nटोकन: ${selectedCscSlip.tokenNumber}\nस्थान: ${selectedCscSlip.location}\n\n*जरूरी कार्य:*\n${selectedCscSlip.actions.map((a, i) => `${i + 1}. ${a}`).join('\n')}\n\n*जरूरी दस्तावेज:*\n${selectedCscSlip.documentsToCarry.map(d => `• ${d}`).join('\n')}\n\n*अनुमानित लाभ:* ${selectedCscSlip.estimatedDirectBenefit}`;
                  try {
                    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                      await navigator.clipboard.writeText(shareText);
                    } else {
                      throw new Error('Clipboard API unavailable');
                    }
                  } catch {
                    if (typeof document !== 'undefined') {
                      const textarea = document.createElement('textarea');
                      textarea.value = shareText;
                      textarea.setAttribute('readonly', '');
                      textarea.style.position = 'fixed';
                      textarea.style.left = '-9999px';
                      textarea.style.opacity = '0';
                      document.body.appendChild(textarea);
                      textarea.focus();
                      textarea.select();
                      try {
                        if (typeof document.execCommand === 'function') {
                          document.execCommand('copy');
                        }
                      } catch (err) {
                        console.warn('Clipboard copy fallback failed:', err);
                      } finally {
                        textarea.remove();
                      }
                    }
                  }
                  setCopiedSlip(true);
                  setTimeout(() => setCopiedSlip(false), 2500);
                }}
                className="h-8 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold gap-1.5"
              >
                {copiedSlip ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <span>📱 Copy for WhatsApp</span>
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* ── 5. SIDE-BY-SIDE SCHEME COMPARISON DIALOG ── */}
      {comparedSchemes.length >= 2 && (
        <Dialog open={isCompareOpen} onOpenChange={setIsCompareOpen}>
          <DialogContent className="max-w-4xl w-[95vw] max-h-[85vh] overflow-y-auto bg-[#090b17] border border-blue-500/30 text-slate-200 p-5 rounded-2xl shadow-2xl">
            <DialogHeader className="border-b border-white/10 pb-3 pr-8">
              <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-400" />
                <span>Compare Government Schemes ({comparedSchemes.length})</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Side-by-side comparison of eligibility status, benefits, required documents, and official portals.
              </DialogDescription>
            </DialogHeader>

            <div className="overflow-x-auto py-2">
              <table className="w-full min-w-[520px] border-collapse text-xs text-left">
                <tbody>
                  <tr className="border-b border-white/10 align-top">
                    <th scope="row" className="py-2.5 pr-3 font-semibold text-slate-400 w-32">
                      Scheme Name
                    </th>
                    {comparedSchemes.map((scheme) => (
                      <td key={scheme.id} className="py-2.5 px-3 font-bold text-white border-l border-white/10">
                        <div>{scheme.name}</div>
                        <div className="text-[10px] font-normal text-slate-400 mt-0.5">{scheme.jurisdiction}</div>
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-white/10 align-top">
                    <th scope="row" className="py-2.5 pr-3 font-semibold text-slate-400">
                      Ministry
                    </th>
                    {comparedSchemes.map((scheme) => (
                      <td key={scheme.id} className="py-2.5 px-3 text-slate-300 border-l border-white/10">
                        {scheme.ministry}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-white/10 align-top">
                    <th scope="row" className="py-2.5 pr-3 font-semibold text-slate-400">
                      Benefit
                    </th>
                    {comparedSchemes.map((scheme) => (
                      <td key={scheme.id} className="py-2.5 px-3 text-blue-200 border-l border-white/10">
                        {scheme.benefitAmount || scheme.benefitSummary || 'Verified Government Benefit'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-white/10 align-top">
                    <th scope="row" className="py-2.5 pr-3 font-semibold text-slate-400">
                      Status
                    </th>
                    {comparedSchemes.map((scheme) => (
                      <td key={scheme.id} className="py-2.5 px-3 border-l border-white/10">
                        <Badge className={getSchemeStatusBadgeClass(scheme.status)}>
                          {scheme.statusLabel ||
                            (scheme.status === 'MATCHES_KNOWN_RULES'
                              ? '✅ Eligible'
                              : '⚠️ Match')}
                        </Badge>
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-white/10 align-top">
                    <th scope="row" className="py-2.5 pr-3 font-semibold text-slate-400">
                      Documents
                    </th>
                    {comparedSchemes.map((scheme) => (
                      <td key={scheme.id} className="py-2.5 px-3 text-slate-300 border-l border-white/10">
                        {scheme.documentsRequired && scheme.documentsRequired.length > 0 ? (
                          <ul className="space-y-1">
                            {scheme.documentsRequired.map((doc, idx) => (
                              <li key={idx} className="flex items-start gap-1 text-[11px]">
                                <FileText className="w-3 h-3 text-blue-400 shrink-0 mt-0.5" />
                                <span>{doc}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-slate-500">Standard KYC Documents</span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr className="align-top">
                    <th scope="row" className="py-2.5 pr-3 font-semibold text-slate-400">
                      Official Portal
                    </th>
                    {comparedSchemes.map((scheme) => (
                      <td key={scheme.id} className="py-2.5 px-3 border-l border-white/10">
                        {scheme.applicationUrl ? (
                          <a
                            href={scheme.applicationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-[11px] transition-colors"
                          >
                            <span>Official Portal</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
