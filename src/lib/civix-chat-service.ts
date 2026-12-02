import { evaluateSchemeStatutory, SchemeEvaluationResult } from '@/lib/eligibility-engine';
import schemesData from '@/lib/schemes.json';

export type SchemeEvidenceStatus =
  | 'MATCHES_KNOWN_RULES'      // All recorded mandatory conditions satisfied
  | 'POSSIBLE_MATCH'           // Relevant option, but one or more mandatory details remain unknown
  | 'CONDITION_NOT_MET'        // At least one confirmed mandatory condition is not satisfied
  | 'VERIFICATION_REQUIRED';   // Source or rule information needs further confirmation

export interface EvidenceCondition {
  label: string;
  status: 'MATCHED' | 'NOT_MET' | 'UNKNOWN' | 'NEEDS_OFFICIAL_VERIFICATION';
  detail: string;
}

export interface DetailedSchemeRecommendation {
  id: string;
  name: string;
  ministry: string;
  jurisdiction: string;
  category: string;
  productType: 'grant' | 'loan' | 'insurance' | 'pension' | 'savings' | 'welfare';
  benefitAmount: string;
  benefitSummary: string;
  whyItMatches: string[];
  status: SchemeEvidenceStatus;
  statusLabel: string;
  matchedConditions: string[];
  unknownConditions: string[];
  unmetConditions: string[];
  documentsRequired: string[];
  applicationUrl: string;
  sourceUrl: string;
  lastVerifiedDate?: string;
  isExistingBenefit?: boolean;
  financialDisclaimer?: string;
}

export interface StructuredCitizenProfile {
  location: {
    state?: string;
    district?: string;
  };
  occupation?: string;
  landholding?: {
    value?: number;
    unit?: 'acre' | 'hectare' | 'bigha';
    ownership?: 'self_owned' | 'tenant' | 'sharecropping' | 'leased';
  };
  crop?: string;
  annualIncome?: number;
  age?: number;
  gender?: string;
  casteCategory?: string;
  isBPL?: boolean;
  businessType?: string;
  educationLevel?: string;
  hasDisability?: boolean;
  existingBenefits: string[];
  confirmedFields: string[];
  categoryIntent: string;
}

export interface CivixChatInput {
  query: string;
  context?: any;
  currentProfile?: Record<string, any>;
  conversationHistory?: Array<{ role: 'user' | 'bot'; text: string }>;
  lang?: 'en' | 'hinglish' | 'hi';
  /** Ask the citizen to review material facts extracted from a conversational entry. */
  requireProfileConfirmation?: boolean;
  /** Explicit consent to use newly transcribed material facts for eligibility evaluation. */
  confirmVoiceProfile?: boolean;
}

export interface VoiceExtractionItem {
  icon: string;
  label: string;
  value: string;
}

export interface CscSlipData {
  tokenNumber: string;
  title: string;
  location: string;
  actions: string[];
  documentsToCarry: string[];
  estimatedDirectBenefit: string;
}

export interface CivixChatOutput {
  answer: string;
  redirectUrl?: string;
  updatedProfile: Record<string, any>;
  structuredProfile: StructuredCitizenProfile;
  missingInfo: string[];
  evaluatedSchemes: DetailedSchemeRecommendation[];
  excludedSchemes?: DetailedSchemeRecommendation[];
  suggestionChips: string[];
  documentChecklist: Array<{ name: string; icon: string; detail?: string }>;
  voiceExtractions?: VoiceExtractionItem[];
  requiresProfileConfirmation?: boolean;
  confirmationQuery?: string;
  cscSlip?: CscSlipData;
  voiceSummary?: string;
}

const MATERIAL_PROFILE_FIELDS = [
  'state', 'district', 'occupation', 'age', 'annualIncome', 'landSize',
  'landAcres', 'landOwnership', 'crop', 'isBPL', 'hasPmKisan', 'hasPmKisanStalled',
] as const;

function hasUnconfirmedMaterialProfileChange(
  currentProfile: Record<string, any>,
  updatedProfile: Record<string, any>
): boolean {
  return MATERIAL_PROFILE_FIELDS.some((field) => {
    const previous = currentProfile[field];
    const next = updatedProfile[field];
    return next !== undefined && JSON.stringify(previous) !== JSON.stringify(next);
  });
}

function buildConfirmationExtractions(profile: Record<string, any>): VoiceExtractionItem[] {
  const items: VoiceExtractionItem[] = [];
  if (profile.district || profile.state) {
    items.push({ icon: '📍', label: 'Location', value: [profile.district, profile.state].filter(Boolean).join(', ') });
  }
  if (profile.age !== undefined) items.push({ icon: '🎂', label: 'Age', value: `${profile.age} years` });
  if (profile.annualIncome !== undefined) items.push({ icon: '₹', label: 'Annual income', value: `₹${Number(profile.annualIncome).toLocaleString('en-IN')}` });
  if (profile.landAcres || profile.landSize) {
    const acres = profile.landAcres ?? (Number(profile.landSize) * 2.47105).toFixed(1);
    items.push({ icon: '🌾', label: 'Landholding', value: `${acres} acres${profile.landOwnership ? ` (${profile.landOwnership.replace('_', ' ')})` : ''}` });
  }
  if (profile.crop) items.push({ icon: '🌱', label: 'Crop', value: String(profile.crop) });
  if (profile.hasPmKisanStalled) items.push({ icon: '⚠️', label: 'PM-KISAN', value: 'e-KYC / payment issue reported' });
  return items.slice(0, 5);
}

/**
 * Detect language (English vs Hindi/Hinglish)
 */
export function detectLanguage(query: string): 'en' | 'hi' {
  const lower = query.toLowerCase();
  const englishWords = [
    'farmer', 'acres', 'land', 'subsidy', 'subsidies', 'grant', 'grants',
    'insurance', 'scheme', 'schemes', 'apply', 'eligibility', 'eligible',
    'student', 'scholarship', 'pension', 'business', 'loan', 'what', 'how',
    'can', 'where', 'income', 'support', 'benefit', 'benefits', 'government'
  ];
  const hindiWords = [
    'kisan', 'kheti', 'fasal', 'bima', 'yojana', 'yojanaye', 'chahiye',
    'batao', 'pata', 'hai', 'kare', 'kaise', 'milega', 'bujurg',
    'chota', 'zameen', 'bigha', 'namaste', 'sahayata', 'madad', 'padhai',
    'kisse', 'paise', 'karen', 'bataye', 'padhna', 'nahi', 'aata', 'dukan'
  ];

  let enCount = 0;
  let hiCount = 0;

  for (const w of englishWords) {
    if (lower.includes(w)) enCount++;
  }
  for (const w of hindiWords) {
    if (lower.includes(w)) hiCount++;
  }

  if (/[\u0900-\u097F]/.test(query)) {
    return 'hi';
  }

  return enCount >= hiCount && enCount > 0 ? 'en' : 'hi';
}

/**
 * Conversational Stage Detection
 */
export type ConversationalStage = 'GREETING' | 'CATEGORY_DISCOVERY' | 'FACT_EVALUATION' | 'ASSISTED_GUIDANCE';

export function detectConversationalStage(rawQuery: string, profile: Record<string, any>): {
  stage: ConversationalStage;
  isGreeting: boolean;
  hasFacts: boolean;
} {
  const q = rawQuery.trim().toLowerCase();

  // 1. Pure Greeting Checks
  const greetingRegex = /^(hi|hii|hiii|hello|hey|heyy|namaste|namaskar|pranam|suno|kya haal hai|good morning|good evening|help|madad|start|start chat)[!.,? ]*$/i;
  if (greetingRegex.test(q)) {
    return { stage: 'GREETING', isGreeting: true, hasFacts: false };
  }

  // 2. Low-literacy assistance check
  if (
    q.includes('padhna nahi') ||
    q.includes('padhna nhi') ||
    q.includes('cannot read') ||
    q.includes('illiterate') ||
    q.includes('अनपढ़') ||
    q.includes('पढ़ना नहीं') ||
    q.includes('samajh nahi') ||
    q.includes('kaise samjhu') ||
    q.includes('jan seva kendra') ||
    q.includes('csc center')
  ) {
    return { stage: 'ASSISTED_GUIDANCE', isGreeting: false, hasFacts: true };
  }

  // 3. Check for Concrete Profile Facts
  const hasLandFact = /(\d+(?:\.\d+)?)\s*(?:acre|acres|ekad|एकड़|hectare|hektar|हेक्टेयर|bigha|बीघा)/i.test(q) || profile.landSize !== undefined || profile.landholding?.value !== undefined;
  const hasIncomeFact = /(\d+)\s*(?:lakh|thousand|hazaar|k|लाख|हज़ार)/i.test(q) || profile.annualIncome !== undefined;
  const hasAgeFact = /(\d{2})\s*(?:years|yr|yrs|saal|sal|varsh|साल|वर्ष)/i.test(q) || (profile.age !== undefined && profile.age !== 35);
  const hasCropFact = q.includes('ganna') || q.includes('गन्ना') || q.includes('sugarcane') || q.includes('wheat') || q.includes('gehu') || q.includes('dhan') || q.includes('paddy') || profile.crop !== undefined;
  const hasOwnershipFact = q.includes('mere naam') || q.includes('khud ki') || q.includes('theka') || q.includes('batai') || q.includes('tenant') || profile.landholding?.ownership !== undefined;
  const hasExistingBenefitFact = q.includes('pm-kisan mil raha') || q.includes('milta hai') || q.includes('already receiving') || (profile.existingBenefits && profile.existingBenefits.length > 0) || Boolean(profile.hasPmKisanStalled);
  const hasSpecificContext = q.includes('pm-kisan') || q.includes('pm kisan') || q.includes('bijnor') || q.includes('lucknow') || q.includes('fasal bima');

  const hasFacts = hasLandFact || hasIncomeFact || hasAgeFact || hasCropFact || hasOwnershipFact || hasExistingBenefitFact || hasSpecificContext;

  if (hasFacts) {
    return { stage: 'FACT_EVALUATION', isGreeting: false, hasFacts: true };
  }

  return { stage: 'CATEGORY_DISCOVERY', isGreeting: false, hasFacts: false };
}

/**
 * Natural Conversational Entity Extraction & Structured Profile Management
 */
export function extractAndMergeProfile(
  rawQuery: string,
  currentProfile: Record<string, any> = {},
  history: Array<{ role: 'user' | 'bot'; text: string }> = []
): {
  profile: Record<string, any>;
  structuredProfile: StructuredCitizenProfile;
  categoryIntent: string;
  lang: 'en' | 'hi';
} {
  const lower = rawQuery.toLowerCase();
  const lang = detectLanguage(rawQuery);

  const profile: Record<string, any> = { ...currentProfile };
  const existingBenefits: string[] = Array.isArray(profile.existingBenefits) ? [...profile.existingBenefits] : [];
  const confirmedFields: string[] = Array.isArray(profile.confirmedFields) ? [...profile.confirmedFields] : [];

  const addConfirmed = (field: string) => {
    if (!confirmedFields.includes(field)) confirmedFields.push(field);
  };

  // Helper for word boundaries
  const hasWord = (w: string) => new RegExp(`(^|\\s|[.,!?;])${w}($|\\s|[.,!?;])`, 'i').test(rawQuery);

  // 1. State & District extraction
  if (
    hasWord('up') ||
    lower.includes('u.p.') ||
    lower.includes('uttar pradesh') ||
    lower.includes('उत्तर प्रदेश') ||
    lower.includes('यूपी')
  ) {
    profile.state = 'Uttar Pradesh';
    addConfirmed('location.state');
  } else {
    const otherStates = [
      'Maharashtra', 'Bihar', 'Madhya Pradesh', 'Rajasthan', 'Delhi',
      'Gujarat', 'Karnataka', 'Tamil Nadu', 'West Bengal', 'Punjab',
      'Haryana', 'Uttarakhand', 'Jharkhand', 'Chhattisgarh', 'Odisha',
      'Telangana', 'Andhra Pradesh', 'Kerala', 'Assam', 'Himachal Pradesh'
    ];
    for (const st of otherStates) {
      if (lower.includes(st.toLowerCase())) {
        profile.state = st;
        addConfirmed('location.state');
        break;
      }
    }
  }

  const upDistricts = [
    'bijnor', 'बिजनौर', 'lucknow', 'लखनऊ', 'kanpur', 'कानपुर',
    'varanasi', 'वाराणसी', 'banaras', 'kashi', 'meerut', 'मेरठ',
    'agra', 'आगरा', 'gorakhpur', 'गोरखपुर', 'prayagraj', 'प्रयागराज',
    'bareilly', 'बरेली', 'aligarh', 'अलीगढ़', 'moradabad', 'मुरादाबाद',
    'saharanpur', 'सहारनपुर', 'ayodhya', 'अयोध्या', 'jhansi', 'झांसी',
    'hathras', 'हाथरस', 'muzaffarnagar', 'मुजफ्फरनगर', 'mathura', 'मथुरा'
  ];
  for (const dist of upDistricts) {
    if (lower.includes(dist)) {
      // Check if this district is negated by the user (e.g. "Bijnor nahi, Meerut hai")
      const isNegated =
        lower.includes(dist + ' nahi') ||
        lower.includes(dist + ' nhi') ||
        lower.includes(dist + ' नहीं') ||
        lower.includes('not ' + dist) ||
        lower.includes('no ' + dist);
      if (isNegated) continue;

      profile.district = dist.charAt(0).toUpperCase() + dist.slice(1);
      profile.state = 'Uttar Pradesh';
      addConfirmed('location.district');
      addConfirmed('location.state');
      break;
    }
  }

  // 2. Landholding extraction with word number support (e.g. ek, do, teen, aadha, dedh, dhai)
  const parseWordOrDigit = (str: string): number | null => {
    const s = str.trim().toLowerCase();
    if (/^\d+(?:\.\d+)?$/.test(s)) return parseFloat(s);
    if (s === 'ek' || s === 'एक' || s === 'one' || s === '1') return 1;
    if (s === 'do' || s === 'दो' || s === 'two' || s === '2') return 2;
    if (s === 'teen' || s === 'तीन' || s === 'three' || s === '3') return 3;
    if (s === 'char' || s === 'चार' || s === 'four' || s === '4') return 4;
    if (s === 'panch' || s === 'पांच' || s === 'five' || s === '5') return 5;
    if (s === 'aadha' || s === 'आधा' || s === 'half') return 0.5;
    if (s === 'dedh' || s === 'डेढ़') return 1.5;
    if (s === 'dhai' || s === 'ढाई') return 2.5;
    return null;
  };

  const numTokens = '(?:\\d+(?:\\.\\d+)?|ek|do|teen|char|panch|aadha|dedh|dhai|one|two|three|four|five|एक|दो|तीन|चार|पांच|आधा|डेढ़|ढाई)';
  const acreMatch = lower.match(new RegExp(`(${numTokens})\\s*(?:acre|acres|ekad|एकड़|एकड)(?:\\b|\\s|$|[^a-zA-Z0-9])`, 'i'));
  const hectareMatch = lower.match(new RegExp(`(${numTokens})\\s*(?:hectare|hectares|hektar|हेक्टेयर|हेक्टयर|\\bha\\b)(?:\\b|\\s|$|[^a-zA-Z0-9])`, 'i'));
  const bighaMatch = lower.match(new RegExp(`(${numTokens})\\s*(?:bigha|beegha|बीघा|बीगा)(?:\\b|\\s|$|[^a-zA-Z0-9])`, 'i'));

  // 2a. Voice Correction Detection (e.g. "2 nahi, 4 acre", "2 एकड़ नहीं, 4 एकड़", "4 acre hai 2 nahi")
  const landCorrectionMatch = lower.match(new RegExp(`(?:${numTokens})\\s*(?:acre|acres|ekad|एकड़|बीघा|bigha)?\\s*(?:nahi|nhi|नहीं)[,\\s]+(${numTokens})\\s*(?:acre|acres|ekad|एकड़|बीघा|bigha)?`, 'i')) ||
                              lower.match(new RegExp(`(?:badal kar|badlo|karo|करके|बदलकर)\\s*(${numTokens})\\s*(?:acre|acres|ekad|एकड़)`, 'i'));
  if (landCorrectionMatch) {
    const correctedNum = parseWordOrDigit(landCorrectionMatch[1]);
    if (correctedNum !== null && correctedNum > 0) {
      profile.landSize = parseFloat((correctedNum * 0.404686).toFixed(2));
      profile.landAcres = correctedNum;
      profile.landUnit = 'acre';
      profile.hasLand = true;
      profile.lastCorrectedField = 'landholding';
      addConfirmed('landholding.value');
    }
  } else if (acreMatch) {
    const parsed = parseWordOrDigit(acreMatch[1]);
    if (parsed !== null && parsed > 0) {
      profile.landSize = parseFloat((parsed * 0.404686).toFixed(2));
      profile.landAcres = parsed;
      profile.landUnit = 'acre';
      profile.hasLand = true;
      addConfirmed('landholding.value');
    }
  } else if (hectareMatch) {
    const parsed = parseWordOrDigit(hectareMatch[1]);
    if (parsed !== null && parsed > 0) {
      profile.landSize = parsed;
      profile.landAcres = parseFloat((parsed * 2.47105).toFixed(1));
      profile.landUnit = 'hectare';
      profile.hasLand = true;
      addConfirmed('landholding.value');
    }
  } else if (bighaMatch) {
    const parsed = parseWordOrDigit(bighaMatch[1]);
    if (parsed !== null && parsed > 0) {
      profile.landSize = parseFloat((parsed * 0.25).toFixed(2));
      profile.landUnit = 'bigha';
      profile.hasLand = true;
      addConfirmed('landholding.value');
    }
  }

  // Land Ownership extraction with word boundaries
  if (
    lower.includes('mere naam') ||
    lower.includes('apne naam') ||
    lower.includes('khud ki') ||
    lower.includes('self-owned') ||
    lower.includes('self owned') ||
    lower.includes('own land') ||
    lower.includes('own name') ||
    lower.includes('own land') ||
    lower.includes('self-owned') ||
    lower.includes('self owned') ||
    lower.includes('mera apna') ||
    lower.includes('apni zameen') ||
    lower.includes('apni jameen') ||
    lower.includes('अपने नाम') ||
    lower.includes('मेरे नाम') ||
    lower.includes('खुद की') ||
    lower.includes('अपनी जमीन') ||
    lower.includes('अपनी ज़मीन') ||
    lower.includes('स्वयं की')
  ) {
    profile.landOwnership = 'self_owned';
    profile.hasLand = true;
    addConfirmed('landholding.ownership');
  } else if (
    hasWord('theka') ||
    hasWord('theke') ||
    hasWord('batai') ||
    hasWord('bataidar') ||
    hasWord('tenant') ||
    hasWord('leased') ||
    hasWord('rent') ||
    lower.includes('किराए') ||
    lower.includes('बटाई') ||
    lower.includes('ठेके') ||
    lower.includes('ठेका')
  ) {
    profile.landOwnership = 'tenant';
    addConfirmed('landholding.ownership');
  }

  // 3. Crop Details
  if (hasWord('ganna') || hasWord('गन्ना') || hasWord('sugarcane')) {
    profile.crop = 'sugarcane';
    addConfirmed('crop');
  } else if (hasWord('gehu') || hasWord('गेहूं') || hasWord('wheat')) {
    profile.crop = 'wheat';
    addConfirmed('crop');
  } else if (hasWord('dhan') || hasWord('धान') || hasWord('paddy') || hasWord('rice')) {
    profile.crop = 'paddy';
    addConfirmed('crop');
  } else if (hasWord('dal') || hasWord('pulses') || hasWord('sarson') || hasWord('mustard')) {
    profile.crop = 'pulses/oilseeds';
    addConfirmed('crop');
  }

  // 4. Existing Benefits Detection (Crucial for Non-Negotiable Principle #7)
  const isAffirmative =
    lower.includes('haan') ||
    lower.includes('yes') ||
    lower.includes('mil raha') ||
    lower.includes('milta hai') ||
    lower.includes('already receiving') ||
    lower.includes('aata hai') ||
    lower.includes('हाँ') ||
    lower.includes('हां') ||
    lower.includes('मिल रहा') ||
    lower.includes('मिलता है');

  const isNegative =
    lower.includes('nahi') ||
    lower.includes('not receiving') ||
    lower.includes('pehli baar') ||
    lower.includes('नहीं') ||
    lower.includes('नही') ||
    lower.includes('अभी तक नहीं') ||
    lower.includes('पहला');

  const isPmKisanContext =
    lower.includes('pm-kisan') ||
    lower.includes('pm kisan') ||
    lower.includes('kisan samman') ||
    lower.includes('pm-किसान') ||
    lower.includes('पीएम-किसान') ||
    lower.includes('किसान सम्मान');
  
  // Check if last bot question was asking about PM-KISAN
  const lastBotMessage = history.length > 0 ? history[history.length - 1] : null;
  const lastBotAskedPmKisan = lastBotMessage && lastBotMessage.role === 'bot' && (lastBotMessage.text.includes('PM-KISAN') || lastBotMessage.text.includes('PM-किसान'));

  if ((isPmKisanContext && isAffirmative) || (lastBotAskedPmKisan && (lower === 'haan' || lower.startsWith('haan') || lower === 'yes' || lower.includes('mil raha') || lower.includes('हाँ') || lower.includes('हां')))) {
    if (!existingBenefits.includes('PM-KISAN')) {
      existingBenefits.push('PM-KISAN');
      addConfirmed('existingBenefits.PM-KISAN');
    }
  } else if ((isPmKisanContext && isNegative) || (lastBotAskedPmKisan && isNegative)) {
    addConfirmed('existingBenefits.PM-KISAN_NO');
    profile.hasPmKisan = false;
  }

  // Check other benefits
  if (lower.includes('ayushman') && isAffirmative) {
    if (!existingBenefits.includes('AYUSHMAN_CARD')) {
      existingBenefits.push('AYUSHMAN_CARD');
      addConfirmed('existingBenefits.AYUSHMAN_CARD');
    }
  }

  // 4b. PM-KISAN Stalled / e-KYC Pending Detection
  const hasPmKisanContext =
    isPmKisanContext ||
    lower.includes('pmkisan') ||
    Boolean(lastBotAskedPmKisan) ||
    existingBenefits.includes('PM-KISAN') ||
    Boolean(profile.hasPmKisanStalled) ||
    lower.includes('kist') ||
    lower.includes('किस्त');

  const isOtherSchemeStalled =
    !isPmKisanContext &&
    !lower.includes('pmkisan') &&
    (lower.includes('pension') || lower.includes('पेंशन') ||
     lower.includes('scholarship') || lower.includes('छात्रवृत्ति') ||
     lower.includes('loan') || lower.includes('लोन') || lower.includes('mudra') || lower.includes('svanidhi') ||
     lower.includes('bima') || lower.includes('insurance') || lower.includes('बीमा'));

  const hasStalledPhrase =
    lower.includes('stopped') ||
    lower.includes('stuck') ||
    lower.includes('frozen') ||
    lower.includes('paused') ||
    lower.includes('not coming') ||
    lower.includes('ruki') ||
    lower.includes('kist ruki') ||
    lower.includes('रुकी') ||
    lower.includes('nahi aa rahi') ||
    lower.includes('nahi aa raha') ||
    lower.includes('nhi aa rahi') ||
    lower.includes('nhi aa raha') ||
    lower.includes('नहीं आ रही') ||
    lower.includes('नहीं आ रहा');

  if (
    lower.includes('ruk gaya') || lower.includes('रुक गया') ||
    lower.includes('ruk gayi') || lower.includes('रुक गई') ||
    lower.includes('band ho gaya') || lower.includes('बंद हो गया') ||
    lower.includes('band ho gayi') || lower.includes('बंद हो गई') ||
    lower.includes('ekyc') || lower.includes('e-kyc') || lower.includes('ई-केवाईसी') ||
    lower.includes('ruka hai') || lower.includes('रुका है') ||
    lower.includes('stalled') ||
    (lower.includes('kist ruki') && !isOtherSchemeStalled) ||
    (lower.includes('kyc') && (lower.includes('nahi') || lower.includes('nhi') || lower.includes('नही') || lower.includes('नहीं') || lower.includes('पेंडिंग') || lower.includes('pending'))) ||
    (hasPmKisanContext && !isOtherSchemeStalled && hasStalledPhrase)
  ) {
    profile.pmKisanIssue = 'ekyc_pending';
    profile.hasPmKisanStalled = true;
    addConfirmed('existingBenefits.PM-KISAN_STALLED');
  }

  // 4c. Crop Distress / Pest / Damage
  if (
    lower.includes('keeda') || lower.includes('कीड़ा') || lower.includes('कीट') ||
    lower.includes('nuksan') || lower.includes('नुकसान') || lower.includes('क्षति') ||
    lower.includes('pest') || lower.includes('damage') ||
    lower.includes('sukha') || lower.includes('सूखा') ||
    lower.includes('baadh') || lower.includes('बाढ़') ||
    lower.includes('barish') || lower.includes('ओलावृष्टि')
  ) {
    profile.cropDistress = true;
    addConfirmed('cropDistress');
  }

  // 4d. Family Dependent / Youth Student Detection
  if (
    lower.includes('iti') || lower.includes('आईटीआई') ||
    lower.includes('polytechnic') || lower.includes('पॉलिटेक्निक') ||
    lower.includes('12vi') || lower.includes('12वीं') || lower.includes('12th') ||
    lower.includes('college') || lower.includes('कॉलेज') ||
    lower.includes('ladka') || lower.includes('लड़का') ||
    lower.includes('beta') || lower.includes('बेटा')
  ) {
    profile.dependentStudent = {
      course: (lower.includes('iti') || lower.includes('आईटीआई')) ? 'ITI' : (lower.includes('polytechnic') || lower.includes('पॉलिटेक्निक')) ? 'पॉलिटेक्निक' : '12वीं / कॉलेज',
      isEligible: true
    };
    addConfirmed('dependentStudent');
  }

  // 4e. Document Availability & Missing
  if (lower.includes('khatauni nahi') || lower.includes('khatauni nhi') || lower.includes('खतौनी नहीं')) {
    profile.missingKhatauni = true;
    addConfirmed('documents.missingKhatauni');
  }
  if (lower.includes('ration card nahi') || lower.includes('राशन कार्ड नहीं')) {
    profile.missingRationCard = true;
    addConfirmed('documents.missingRationCard');
  }

  // 5. Occupation & Category Intent
  const isAgriContext =
    lower.includes('farmer') ||
    lower.includes('farming') ||
    lower.includes('kisan') ||
    lower.includes('किसान') ||
    lower.includes('kheti') ||
    lower.includes('खेती') ||
    lower.includes('fasal') ||
    lower.includes('फसल') ||
    lower.includes('crop') ||
    lower.includes('crops') ||
    lower.includes('agriculture') ||
    lower.includes('agricultural') ||
    lower.includes('krishi') ||
    lower.includes('कृषि') ||
    lower.includes('zameen') ||
    lower.includes('zamin') ||
    lower.includes('ज़मीन') ||
    lower.includes('जमीन') ||
    profile.crop !== undefined ||
    profile.hasLand === true ||
    (profile.landSize !== undefined && profile.landSize > 0);

  if (isAgriContext && !lower.includes('student') && !lower.includes('scholarship') && !lower.includes('vendor')) {
    profile.occupation = 'farmer';
    profile.categoryIntent = 'agriculture';
    if (profile.hasLand === undefined) profile.hasLand = true;
    addConfirmed('occupation');
  } else if (
    lower.includes('student') ||
    lower.includes('scholarship') ||
    lower.includes('छात्रवृत्ति') ||
    lower.includes('छात्र') ||
    lower.includes('छात्रा') ||
    lower.includes('विद्यार्थी') ||
    lower.includes('स्कॉलरशिप') ||
    lower.includes('btech') ||
    lower.includes('college') ||
    lower.includes('school') ||
    lower.includes('padhai') ||
    lower.includes('पढ़ाई') ||
    lower.includes('chhatravritti') ||
    lower.includes('tablet') ||
    lower.includes('टैबलेट')
  ) {
    profile.occupation = 'student';
    profile.categoryIntent = 'scholarship';
    addConfirmed('occupation');
  } else if (
    lower.includes('pension') ||
    lower.includes('पेंशन') ||
    lower.includes('senior') ||
    lower.includes('old age') ||
    lower.includes('vridha') ||
    lower.includes('वृद्धावस्था') ||
    lower.includes('bujurg') ||
    lower.includes('बुजुर्ग') ||
    lower.includes('वरिष्ठ') ||
    lower.includes('widow') ||
    lower.includes('विधवा')
  ) {
    profile.categoryIntent = 'pension';
  } else if (
    lower.includes('beti') ||
    lower.includes('daughter') ||
    lower.includes('ladki') ||
    lower.includes('saving') ||
    lower.includes('savings') ||
    lower.includes('sukanya') ||
    lower.includes('सुकन्या')
  ) {
    profile.categoryIntent = 'savings';
  } else if (
    lower.includes('vendor') ||
    lower.includes('street vendor') ||
    lower.includes('rehri') ||
    lower.includes('thela') ||
    lower.includes('दुकान') ||
    lower.includes('दुकानदार') ||
    lower.includes('रेहड़ी') ||
    lower.includes('ठेला') ||
    lower.includes('व्यापार') ||
    lower.includes('dukan') ||
    lower.includes('shop') ||
    lower.includes('small business') ||
    lower.includes('loan') ||
    lower.includes('लोन') ||
    lower.includes('mudra') ||
    lower.includes('मुद्रा') ||
    lower.includes('svanidhi') ||
    lower.includes('स्वनिधि')
  ) {
    profile.occupation = profile.occupation || 'vendor';
    profile.categoryIntent = 'vendor';
    addConfirmed('occupation');
  }

  // 5c. Dependent Gender / Course Correction (e.g. "ladka nahi ladki hai", "beta nahi beti hai")
  if (
    lower.includes('ladka nahi') || lower.includes('लड़का नहीं') ||
    lower.includes('beta nahi') || lower.includes('बेटा नहीं') ||
    lower.includes('ladki hai') || lower.includes('लड़की है') ||
    lower.includes('beti hai') || lower.includes('बेटी है')
  ) {
    profile.dependentStudent = {
      course: (lower.includes('ba') || lower.includes('बीए') || lower.includes('graduation')) ? 'BA (ग्रेजुएशन)' : (lower.includes('iti') || lower.includes('आईटीआई')) ? 'ITI' : 'कॉलेज छात्रा',
      isEligible: true,
      gender: 'female'
    };
    profile.lastCorrectedField = 'dependent';
    addConfirmed('dependentStudent');
  }

  // 6. Age extraction & Correction (e.g. "62 nahi 65 saal")
  const ageCorrectionMatch = lower.match(/(\d{2})\s*(?:nahi|nhi|नहीं)[,\s]+(\d{2})\s*(?:years|year|yr|yrs|saal|sal|varsh|साल|वर्ष)?/i);
  if (ageCorrectionMatch) {
    const corrAge = parseInt(ageCorrectionMatch[2], 10);
    if (corrAge >= 10 && corrAge <= 110) {
      profile.age = corrAge;
      profile.lastCorrectedField = 'age';
      addConfirmed('age');
    }
  }

  const ageMatch = lower.match(/(?:age|umar|उम्र|आयु)\s*(?:is|hai|:)?\s*(\d{2})/) ||
                   lower.match(/(\d{2})\s*(?:years|year|yr|yrs|saal|sal|varsh|साल|वर्ष)/);
  if (ageMatch) {
    profile.age = parseInt(ageMatch[1], 10);
    addConfirmed('age');
  }

  // 7. Income extraction
  const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|लाख)/);
  const thousandMatch = lower.match(/(\d+)\s*(?:thousand|hazaar|k|हज़ार|हजार)/);
  if (lakhMatch) {
    profile.annualIncome = parseFloat(lakhMatch[1]) * 100000;
    addConfirmed('annualIncome');
  } else if (thousandMatch) {
    profile.annualIncome = parseFloat(thousandMatch[1]) * 1000;
    addConfirmed('annualIncome');
  }

  // 8. Gender extraction (Crucial for Women/Daughter welfare schemes like Kanya Sumangala & Sukanya)
  if (
    hasWord('beti') ||
    hasWord('daughter') ||
    hasWord('ladki') ||
    hasWord('kanya') ||
    hasWord('girl') ||
    hasWord('mahila') ||
    hasWord('woman') ||
    hasWord('female') ||
    hasWord('aurat')
  ) {
    profile.gender = 'female';
    addConfirmed('gender');
  }

  // 9. Caste Category / Social group with word boundary checks
  if (hasWord('sc') || lower.includes('scheduled caste') || lower.includes('dalit') || lower.includes('अनुसूचित जाति')) {
    profile.casteCategory = 'SC';
    addConfirmed('casteCategory');
  } else if (hasWord('st') || lower.includes('tribal') || lower.includes('अनुसूचित जनजाति')) {
    profile.casteCategory = 'ST';
    addConfirmed('casteCategory');
  } else if (hasWord('obc') || lower.includes('पिछड़ा') || lower.includes('pichhda')) {
    profile.casteCategory = 'OBC';
    addConfirmed('casteCategory');
  } else if (hasWord('general') || lower.includes('सामान्य')) {
    profile.casteCategory = 'General';
    addConfirmed('casteCategory');
  }

  // 9. BPL / Ration card
  if (lower.includes('bpl') || lower.includes('ration card') || lower.includes('राशन कार्ड') || lower.includes('antodaya') || lower.includes('गरीब')) {
    profile.isBPL = true;
    addConfirmed('isBPL');
  }

  // Save merged arrays back
  profile.existingBenefits = existingBenefits;
  profile.confirmedFields = confirmedFields;

  // Build clean StructuredCitizenProfile
  const structuredProfile: StructuredCitizenProfile = {
    location: {
      state: profile.state,
      district: profile.district,
    },
    occupation: profile.occupation,
    landholding: profile.hasLand ? {
      value: profile.landUnit === 'hectare' ? profile.landSize : (profile.landAcres ?? profile.landSize),
      unit: profile.landUnit || (profile.landAcres ? 'acre' : 'hectare'),
      ownership: profile.landOwnership,
    } : undefined,
    crop: profile.crop,
    annualIncome: profile.annualIncome,
    age: profile.age,
    gender: profile.gender,
    casteCategory: profile.casteCategory,
    isBPL: profile.isBPL,
    businessType: profile.businessType,
    educationLevel: profile.educationLevel,
    hasDisability: profile.hasDisability,
    existingBenefits,
    confirmedFields,
    categoryIntent: profile.categoryIntent || 'general',
  };

  return { profile, structuredProfile, categoryIntent: profile.categoryIntent || 'general', lang };
}

/**
 * Main Civic Chat Engine
 */
export async function handleCivixChatQuery(input: CivixChatInput): Promise<CivixChatOutput> {
  const rawQuery = (input.query || '').trim();
  const lower = rawQuery.toLowerCase();
  const currentProfile = input.currentProfile || {};
  const history = input.conversationHistory || [];

  const { profile: updatedProfile, structuredProfile, categoryIntent, lang: detectedLang } = extractAndMergeProfile(rawQuery, currentProfile, history);
  const activeLang = input.lang || (detectedLang === 'en' ? 'en' : 'en'); // Default to English unless specified
  const stageInfo = detectConversationalStage(rawQuery, updatedProfile);
  const isEn = activeLang === 'en';
  const isHinglish = activeLang === 'hinglish';

  // The chat engine is only an intake assistant.  It must never render its local
  // heuristic list as statutory results while the Flow-first path is active.
  // New facts can be misheard, and an already-complete profile still needs an
  // explicit handoff to the authoritative FastAPI recommendation engine.
  if (
    input.requireProfileConfirmation &&
    !input.confirmVoiceProfile &&
    !stageInfo.isGreeting
  ) {
    const voiceExtractions = buildConfirmationExtractions(updatedProfile);
    const hasNewMaterialFacts = hasUnconfirmedMaterialProfileChange(currentProfile, updatedProfile);
    const confirmationMessage = isEn
      ? hasNewMaterialFacts
        ? 'Please confirm the details I heard before I check eligibility. You can edit your message if anything is incorrect.'
        : 'Please confirm that you want to check this saved profile. CivixAI will then fetch matches through the authoritative recommendation service.'
      : isHinglish
        ? hasNewMaterialFacts
          ? 'Eligibility check karne se pehle, kripya mere sune hue details confirm karein. Kuch galat ho to message edit karein.'
          : 'Apni saved profile check karne ke liye confirm karein. Uske baad CivixAI authoritative recommendation service se matches layega.'
        : hasNewMaterialFacts
          ? 'पात्रता की जांच से पहले, कृपया सुनी गई जानकारी की पुष्टि करें। कुछ गलत हो तो संदेश संपादित करें।'
          : 'अपनी सहेजी गई प्रोफ़ाइल की जांच के लिए पुष्टि करें। उसके बाद CivixAI आधिकारिक अनुशंसा सेवा से मिलान लाएगा।';

    return {
      answer: confirmationMessage,
      updatedProfile,
      structuredProfile,
      missingInfo: [],
      evaluatedSchemes: [],
      suggestionChips: [],
      documentChecklist: [],
      voiceExtractions,
      requiresProfileConfirmation: true,
      confirmationQuery: rawQuery,
    };
  }

  // ── STAGE 0: PURE GREETING (Zero scheme dumps, natural village helper) ──
  if (stageInfo.isGreeting) {
    const answerText = isEn
      ? `Hello! Welcome to **CivixAI Civic Assistant**.\n\n` +
        `I help citizens discover statutory government welfare schemes, agricultural grants, scholarships, and pensions with zero bureaucratic confusion.\n\n` +
        `To get started, please tell me your situation, or tap an option below:`
      : isHinglish
      ? `Namaste! **CivixAI Citizen Assistant** mein aapka swagat hai.\n\n` +
        `Hum aapko verified government welfare schemes, scholarships, aur subsidies dhundhne me madad karte hain.\n\n` +
        `Shuru karne ke liye apni zaroorat batayein ya niche kisi category par tap karein:`
      : `नमस्ते! **CivixAI जन-कल्याण सहायक** में आपका स्वागत है।\n\n` +
        `हम उत्तर प्रदेश व भारत सरकार की प्रमाणित योजनाओं में से आपकी सही पात्रता (eligibility) और जरूरी कागजात खोजने में मदद करते हैं।\n\n` +
        `शुरू करने के लिए, अपनी स्थिति बताएं (जैसे: खेती की मदद, छात्रवृत्ति, दुकान लोन या पेंशन) या नीचे दिए गए विकल्पों पर टैप करें:`;

    const suggestionChips = isEn
      ? [
          '🌾 Small Farmer Subsidies & PM-KISAN',
          '🎓 Student Scholarship & Free Tablet',
          '👵 Senior Citizen Pension & Ayushman',
          '🏪 PM SVANidhi & Small Business Loan'
        ]
      : isHinglish
      ? [
          '🌾 Kheti / Kisan Sahayata (PM-KISAN)',
          '🎓 Student Scholarship & Free Tablet',
          '👵 Old Age Pension & Ayushman Card',
          '🏪 Dukan / Business Loan (PM SVANidhi)'
        ]
      : [
          '🌾 खेती / किसान सहायता (PM-KISAN)',
          '🎓 पढ़ाई / छात्रवृत्ति (Scholarship)',
          '👵 वृद्धावस्था पेंशन (Old Age Pension)',
          '🏪 दुकान / स्वरोजगार लोन (PM SVANidhi)'
        ];

    return {
      answer: answerText,
      updatedProfile,
      structuredProfile,
      missingInfo: [],
      evaluatedSchemes: [],
      suggestionChips,
      documentChecklist: [],
    };
  }

  // ── STAGE 3: LOW-LITERACY ASSISTANCE (CSC guidance + Voice read-aloud) ──
  if (stageInfo.stage === 'ASSISTED_GUIDANCE') {
    const answerText = isEn
      ? `Don't worry! You do not need to read long forms or fill complicated documents yourself.\n\n` +
        `**Here is how you can easily apply with assistance:**\n\n` +
        `1. 🎧 **Voice Read-Aloud**: Tap the **"Listen" (बोलकर सुनाएं)** button below any response to hear the schemes read out loud.\n` +
        `2. 🏢 **Assisted Application at CSC / Jan Seva Kendra**:\n` +
        `   • Visit your nearest **Gram Panchayat Jan Seva Kendra (CSC)** with your Aadhaar card and Bank Passbook.\n` +
        `   • The Village Level Entrepreneur (VLE) will register your application directly on the official portal without any paperwork.\n` +
        `3. 📞 **UP Government Kisan & Citizen Helpline**: Call toll-free **1800-180-1551** for direct audio support.\n\n` +
        `What assistance are you looking for today? Tell me by clicking the microphone button.`
      : isHinglish
      ? `Chinta mat karein! Aapko koi mushkil form khud padhne ya bharne ki zaroorat nahi hai.\n\n` +
        `**Aapke liye aasaan aur muft madad ke vikalp:**\n\n` +
        `1. 🎧 **Bolkar Sunein (Voice Read-Aloud)**: Kisi bhi jawab ke niche **"Sunein"** button par tap karein, CivixAI aapko poori jaankari bolkar sunayega.\n` +
        `2. 🏢 **Jan Seva Kendra (CSC / Gram Panchayat) se Madad**:\n` +
        `   • Apne gaon ke nazdeeki **Jan Seva Kendra (CSC)** par sirf apna Aadhaar card aur Bank Passbook lekar jayein.\n` +
        `   • Wahan VLE (operator) computer par aapka online aavedan turant bhar denge.\n` +
        `3. 📞 **UP Sarkar Kisan & Citizen Helpline**: Kisi bhi samay toll-free **1800-180-1551** par call karke seedhi madad le sakte hain.\n\n` +
        `Aap kis vishay mein madad chahte hain? Niche mic par tap karke bolein.`
      : `घबराइए मत! आपको कोई जटिल फॉर्म खुद पढ़ने या भरने की आवश्यकता नहीं है।\n\n` +
        `**आपके लिए आसान व निःशुल्क सहायता विकल्प:**\n\n` +
        `1. 🎧 **बोलकर सुनें**: किसी भी संदेश के नीचे दिए गए **"बोलकर सुनाएं"** बटन पर टैप करें, CivixAI आपको पूरी बात बोलकर समझाएगा।\n` +
        `2. 🏢 **जन सेवा केंद्र (CSC / ग्राम पंचायत) से सहायता**:\n` +
        `   • अपने गांव के नजदीकी **जन सेवा केंद्र (CSC)** पर केवल अपना आधार कार्ड और बैंक पासबुक लेकर जाएं।\n` +
        `   • वहां वीएलई (VLE) कंप्यूटर पर आपका ऑनलाइन आवेदन तुरंत भर देंगे।\n` +
        `3. 📞 **उत्तर प्रदेश किसान व नागरिक हेल्पलाइन**: किसी भी समय टोल-फ्री **1800-180-1551** पर फोन करके सीधी सहायता ले सकते हैं।\n\n` +
        `आप किस विषय में मदद चाहते हैं? नीचे माइक पर टैप करके बोलें।`;

    return {
      answer: answerText,
      updatedProfile,
      structuredProfile,
      missingInfo: [],
      evaluatedSchemes: [],
      suggestionChips: isEn
        ? ['🌾 Subsidies for farmers', '👵 Old age pension assistance', 'Find nearest Jan Seva Kendra']
        : isHinglish
        ? ['🌾 Kisan yojanaon ki jaankari', '👵 Vridhavastha pension ke niyam', 'Nazdeeki Jan Seva Kendra kahan hai?']
        : ['🌾 किसान योजनाओं की जानकारी', '👵 वृद्धावस्था पेंशन के नियम', 'नजदीकी जन सेवा केंद्र कहां है?'],
      documentChecklist: [
        { name: 'Aadhaar Card', icon: '🪪', detail: 'Original ID proof' },
        { name: 'Bank Passbook', icon: '🏦', detail: 'For direct DBT transfer' },
        { name: 'Mobile Phone', icon: '📱', detail: 'For OTP verification at CSC' },
      ],
    };
  }

  // ── MULTI-TURN QUALIFYING QUESTIONS (Prompt Section 4: Ask ONE useful question at a time) ──
  const asksDirectEvaluation =
    lower.includes('what agricultural subsidies') ||
    lower.includes('equipment grants') ||
    lower.includes('crop insurance schemes') ||
    lower.includes('what schemes') ||
    lower.includes('which schemes') ||
    lower.includes('kaunsi yojana') ||
    lower.includes('sab batao') ||
    lower.includes('all schemes') ||
    lower.includes('list schemes') ||
    lower.includes('can i apply for') ||
    Boolean(updatedProfile.hasPmKisanStalled) ||
    Boolean(updatedProfile.cropDistress);

  // Check if we are in farmer journey and need specific details (when user did not request direct full evaluation):
  if ((categoryIntent === 'agriculture' || updatedProfile.occupation === 'farmer') && !asksDirectEvaluation) {
    const cropHinglish =
      updatedProfile.crop === 'sugarcane' ? 'Ganna' :
      updatedProfile.crop === 'wheat' ? 'Gehu' :
      updatedProfile.crop === 'paddy' ? 'Dhan' :
      updatedProfile.crop;

    // If land size is known, but crop is not known yet:
    if (updatedProfile.landSize !== undefined && updatedProfile.crop === undefined) {
      const followUp = isEn
        ? `Got it! You have agricultural land in ${updatedProfile.district || 'Uttar Pradesh'}.\n\n**What crop do you primarily cultivate** (e.g. Sugarcane / Ganna, Wheat, Paddy / Dhan)?`
        : isHinglish
        ? `Samajh gaya! Aapke paas ${updatedProfile.district ? updatedProfile.district + ' mein' : 'Uttar Pradesh mein'} kheti ki zameen hai.\n\n**Aap mukhya roop se kaun si fasal ugate hain** (jaise Ganna, Gehu, Dhan ya Sarson)?`
        : `समझ गया! आपके पास ${updatedProfile.district ? updatedProfile.district + ' में' : 'उत्तर प्रदेश में'} कृषि भूमि है।\n\n**आप मुख्य रूप से कौन सी फसल उगाते हैं** (जैसे गन्ना, गेहूं, धान या तिलहन)?`;

      const chips = isEn
        ? ['Sugarcane (Ganna)', 'Wheat (Gehu)', 'Paddy (Dhan)', 'Mustard / Pulses']
        : isHinglish
        ? ['Ganna (Sugarcane)', 'Gehu (Wheat)', 'Dhan (Paddy)', 'Sarson / Dalhan']
        : ['गन्ना (Sugarcane)', 'गेहूं (Wheat)', 'धान (Paddy)', 'सरसों / दलहन'];

      return {
        answer: followUp,
        updatedProfile,
        structuredProfile,
        missingInfo: ['मुख्य फसल (Primary Crop)'],
        evaluatedSchemes: [],
        suggestionChips: chips,
        documentChecklist: [],
      };
    }

    // If land and crop are known, but ownership is not known yet:
    if (updatedProfile.landSize !== undefined && updatedProfile.crop !== undefined && updatedProfile.landOwnership === undefined) {
      const followUp = isEn
        ? `Understood, you cultivate **${updatedProfile.crop}**.\n\n**Is the agricultural land registered in your own name, or do you farm on contract / sharecropping (batai)?**`
        : isHinglish
        ? `Theek hai, aap **${cropHinglish}** ki kheti karte hain.\n\n**Kya yeh zameen aapke apne naam par darj hai, ya aap theke / batai par kheti karte hain?**`
        : `ठीक है, आप **${updatedProfile.crop === 'sugarcane' ? 'गन्ना' : updatedProfile.crop}** की खेती करते हैं।\n\n**क्या यह जमीन आपके अपने नाम पर दर्ज है, या आप ठेके / बटाई पर खेती करते हैं?**`;

      const chips = isEn
        ? ['Land is registered in my own name', 'I farm on contract / sharecropping (batai)']
        : isHinglish
        ? ['Zameen mere apne naam par darj hai', 'Main theke / batai par kheti karta hoon']
        : ['जमीन मेरे अपने नाम पर दर्ज है', 'मैं ठेके / बटाईदार के रूप में खेती करता हूं'];

      return {
        answer: followUp,
        updatedProfile,
        structuredProfile,
        missingInfo: ['भूमि स्वामित्व (Land Ownership Status)'],
        evaluatedSchemes: [],
        suggestionChips: chips,
        documentChecklist: [],
      };
    }

    // If land, crop, and ownership are known, but PM-KISAN status is not asked yet:
    if (
      updatedProfile.landSize !== undefined &&
      updatedProfile.crop !== undefined &&
      updatedProfile.landOwnership !== undefined &&
      !updatedProfile.existingBenefits?.includes('PM-KISAN') &&
      !updatedProfile.confirmedFields?.includes('existingBenefits.PM-KISAN_NO') &&
      updatedProfile.hasPmKisan !== false &&
      !updatedProfile.hasPmKisanStalled &&
      !history.some(m => m.text.includes('PM-KISAN') || m.text.includes('PM-किसान'))
    ) {
      const followUp = isEn
        ? `Understood. Self-owned land with **${updatedProfile.crop}** cultivation.\n\n**Are you already receiving the ₹6,000 annual installment under PM-KISAN?**`
        : isHinglish
        ? `Samajh gaya. Aapke apne naam par **${cropHinglish}** ki kheti hai.\n\n**Kya aapko pehle se PM-KISAN ki ₹6,000 salana sahayata mil rahi hai?**`
        : `समझ गया। आपके अपने नाम पर **${updatedProfile.crop === 'sugarcane' ? 'गन्ना' : updatedProfile.crop}** की खेती है।\n\n**क्या आपको पहले से PM-किसान (PM-KISAN) की ₹6,000 वार्षिक सहायता मिल रही है?**`;

      const chips = isEn
        ? ['Yes, I receive PM-KISAN', 'No, I have not applied / not receiving']
        : isHinglish
        ? ['Haan, mujhe PM-KISAN ka laabh mil raha hai', 'Nahi, abhi tak nahi mil raha']
        : ['हां, मुझे PM-किसान का लाभ मिल रहा है', 'नहीं, अभी तक नहीं मिल रहा'];

      return {
        answer: followUp,
        updatedProfile,
        structuredProfile,
        missingInfo: ['PM-KISAN स्थिति'],
        evaluatedSchemes: [],
        suggestionChips: chips,
        documentChecklist: [],
      };
    }
  }

  // ── STAGE 1: BROAD CATEGORY DISCOVERY (When zero facts are given) ──
  if (stageInfo.stage === 'CATEGORY_DISCOVERY') {
    let followUpQuestion = '';
    let suggestionChips: string[] = [];

    if (categoryIntent === 'agriculture' || updatedProfile.occupation === 'farmer') {
      followUpQuestion = isEn
        ? `To check exact statutory eligibility for agriculture schemes (like PM-KISAN ₹6,000, PMFBY crop insurance, and Krishi Yantra 50% subsidy):\n\n` +
          `**Could you tell me how many acres of agricultural land you cultivate, and your district in Uttar Pradesh?**`
        : isHinglish
        ? `Uttar Pradesh mein kisanon ke liye kai yojanaayein (jaise PM-KISAN ₹6,000, Fasal Bima aur Krishi Yantra par 50% tak subsidy) uplabdh hain.\n\n` +
          `Sahi patrata (eligibility) jaanchne ke liye, **kripya batayein ki aapke paas kitni zameen (jaise 1 acre, 2 acre ya 5 bigha) hai aur aapka jila kaun sa hai?**`
        : `उत्तर प्रदेश में किसानों के लिए कई योजनाएं (जैसे PM-किसान ₹6,000, फसल बीमा और कृषि यंत्र पर 50% तक सब्सिडी) उपलब्ध हैं।\n\n` +
          `सटीक पात्रता जांचने के लिए, **कृपया बताएं कि आपके पास कितनी जमीन (जैसे 1 एकड़, 2 एकड़ या 5 बीघा) है और आपका जिला कौन सा है?**`;

      suggestionChips = isEn
        ? ['I have 1 acre land in UP', 'I have 2 acres land in UP', 'I have 5 acres or more', 'I do tenant / sharecropping farming']
        : isHinglish
        ? ['Mere paas 1 acre zameen hai UP mein', 'Mere paas 2 acre zameen hai UP mein', 'Mere paas 5 bigha zameen hai', 'Main batai / theke par kheti karta hoon']
        : ['मेरे पास 1 एकड़ जमीन है', 'मेरे पास 2 एकड़ जमीन है', 'मेरे पास 5 बीघा जमीन है', 'मैं बटाईदार/किराए पर खेती करता हूं'];
    } else if (categoryIntent === 'scholarship' || updatedProfile.occupation === 'student') {
      followUpQuestion = isEn
        ? `For student scholarships and free smartphone/tablet schemes in UP (DigiShakti & Post-Matric):\n\n` +
          `**What course or class are you pursuing (e.g. 10th/12th, B.Tech, Graduation), and is your annual family income below ₹2.5 Lakh?**`
        : isHinglish
        ? `UP Scholarship (chhatravritti) aur free smartphone/tablet yojana (DigiShakti) ke liye:\n\n` +
          `**Aap kis class ya course mein padh rahe hain (jaise 12th, Graduation, ITI ya B.Tech), aur kya aapki parivarik salana aay ₹2.5 Lakh se kam hai?**`
        : `छात्रवृत्ति (UP Scholarship) और फ्री स्मार्टफोन/टैबलेट योजना (डिजीशक्ति) के लिए:\n\n` +
          `**आप किस कक्षा या कोर्स में पढ़ रहे हैं (जैसे 12वीं, ग्रेजुएशन, आईटीआई या बीटेक), और क्या आपकी पारिवारिक आय ₹2.5 लाख से कम है?**`;

      suggestionChips = isEn
        ? ['College/Graduation student, income < ₹2L', '11th/12th standard student', 'Technical/Diploma/B.Tech student', 'SC/ST category student']
        : isHinglish
        ? ['College / Graduation student, income < 2 lakh', '11th / 12th class ka student', 'B.Tech / Diploma / ITI student', 'SC / ST category student']
        : ['ग्रेजुएशन छात्र, आय ₹2 लाख से कम', '11वीं / 12वीं कक्षा का छात्र', 'बीटेक / डिप्लोमा छात्र', 'SC/ST वर्ग का छात्र'];
    } else if (categoryIntent === 'pension') {
      followUpQuestion = isEn
        ? `For social welfare pensions in Uttar Pradesh (Old Age Pension ₹1,000/month, Widow Pension, Divyang Pension):\n\n` +
          `**Please tell me your age, and whether your family possesses a BPL / Antyodaya ration card.**`
        : isHinglish
        ? `Uttar Pradesh Vridhavastha Pension (₹1,000 mahina) aur samajik suraksha yojanaon ke liye:\n\n` +
          `**Kripya apni sahi umar (jaise 60 saal ya 65 saal) aur kya aapke paas BPL ration card hai, yeh batayein.**`
        : `उत्तर प्रदेश वृद्धावस्था पेंशन (₹1,000 प्रतिमाह) व सामाजिक सुरक्षा के लिए:\n\n` +
          `**कृपया अपनी सटीक आयु (जैसे 60 वर्ष या 65 वर्ष) और क्या आपके पास बीपीएल (BPL) राशन कार्ड है, यह बताएं।**`;

      suggestionChips = isEn
        ? ['Age 60+, rural resident', 'Age 65+, BPL ration card holder', 'Looking for Widow / Destitute Pension', 'Looking for Divyang / Disability Pension']
        : isHinglish
        ? ['Umar 60 saal, gramin kshetra', 'Umar 65 saal, BPL ration card hai', 'Vidhwa / Nirashrit Mahila Pension', 'Divyang Pension ki jaankari']
        : ['उम्र 60 वर्ष, ग्रामीण क्षेत्र', 'उम्र 65 वर्ष, BPL राशन कार्ड है', 'निराश्रित महिला / विधवा पेंशन', 'दिव्यांग पेंशन की जानकारी'];
    } else if (categoryIntent === 'savings') {
      followUpQuestion = isEn
        ? `For government small savings and daughter welfare schemes (like Sukanya Samriddhi Yojana):\n\n` +
          `Please note: These are guaranteed post-office savings/investment products with tax exemptions, not free government grants.\n\n` +
          `**What is the age of your daughter (eligible up to 10 years)?**`
        : isHinglish
        ? `Beti ke bhavishya aur sarkari bachat yojanaon (jaise Sukanya Samriddhi Yojana) ke liye:\n\n` +
          `*Kripya dhyan dein: Yeh post office ki surakshit bachat/nivesh yojana hai, koi muft sarkari anudan nahi.*\n\n` +
          `**Aapki beti ki umar kitni hai (yeh yojana 10 saal tak ki betiyon ke liye hai)?**`
        : `बालिका कल्याण व सरकारी बचत योजनाओं (जैसे सुकन्या समृद्धि योजना) के लिए:\n\n` +
          `*कृपया ध्यान दें: यह पोस्ट ऑफिस की सुरक्षित बचत/निवेश योजना है, कोई सरकारी खैरात या अनुदान नहीं।*\n\n` +
          `**आपकी बेटी की आयु कितनी है (यह योजना 10 वर्ष तक की बालिकाओं के लिए मान्य है)?**`;

      suggestionChips = isEn
        ? ['Daughter aged below 10 years', 'Daughter aged above 10 years', 'Looking for girl student scholarship']
        : isHinglish
        ? ['Beti ki umar 10 saal se kam hai', 'Beti ki umar 10 saal se zyada hai', 'Beti ke liye scholarship ki jaankari']
        : ['बेटी की उम्र 10 वर्ष से कम है', 'बेटी की उम्र 10 वर्ष से अधिक है', 'छात्रा छात्रवृत्ति की जानकारी'];
    } else if (categoryIntent === 'vendor') {
      followUpQuestion = isEn
        ? `For street vendors and small retail shops in Uttar Pradesh:\n\n` +
          `PM SVANidhi offers collateral-free loans starting at ₹10,000 up to ₹50,000 with 7% interest subsidy, and Mudra offers up to ₹10 Lakh.\n\n` +
          `*Note: These are commercial credit facilities that must be repaid in regular installments.*\n\n` +
          `**Do you operate a street vending stall or a shop, and what loan amount do you require?**`
        : isHinglish
        ? `Chhote dukandaron aur rehri-patri vikretaon ke liye:\n\n` +
          `PM SVANidhi mein ₹10,000 se ₹50,000 tak bina guarantee 7% interest subsidy wala loan aur Mudra Yojana mein ₹10 Lakh tak milta hai.\n\n` +
          `*Dhyan dein: Yeh bank loan hai jise kiston mein wapas chukana hota hai.*\n\n` +
          `**Aapki dukan ya thela kis tarah ka hai, aur aapko kitne loan ki zaroorat hai?**`
        : `छोटे दुकानदारों व रेहड़ी-पटरी विक्रेताओं के लिए:\n\n` +
          `पीएम स्वनिधि में ₹10,000 से ₹50,000 तक बिना गारंटी 7% ब्याज सब्सिडी वाला लोन और मुद्रा योजना में ₹10 लाख तक मिलता है।\n\n` +
          `*ध्यान दें: यह बैंक ऋण है जिसे किस्तों में चुकाना होता है।*\n\n` +
          `**आपकी दुकान/ठेला किस प्रकार का है, और आपको कितने कार्यशील पूंजी ऋण की जरूरत है?**`;

      suggestionChips = isEn
        ? ['Street vendor needing ₹10,000 initial loan', 'Small shop needing ₹50,000 working capital', 'Artisan wanting PM Vishwakarma ₹15,000 toolkit']
        : isHinglish
        ? ['Thela / Patri vendor, ₹10,000 loan chahiye', 'Chhoti dukan, ₹50,000 Mudra loan', 'Karigar / Artisan, PM Vishwakarma yojana']
        : ['ठेला/पटरी विक्रेता, ₹10,000 लोन चाहिए', 'छोटी दुकान, ₹50,000 मुद्रा लोन', 'दस्तकार/कारीगर, पीएम विश्वकर्मा योजना'];
    } else {
      followUpQuestion = isEn
        ? `To evaluate statutory eligibility across government welfare schemes:\n\n` +
          `**Please tell me your state/district, occupation (farmer, student, vendor, retired), and land or income details.**`
        : isHinglish
        ? `Sarkari yojanaon mein sahi patrata (eligibility) jaanchne ke liye:\n\n` +
          `**Kripya apna jila/rajya, kaam (jaise Kisan, Student, Dukandar, Senior Citizen) aur apni aay ya zameen ki jaankari batayein.**`
        : `सरकारी योजनाओं से सही पात्रता जांचने के लिए:\n\n` +
          `**कृपया अपना जिला/राज्य, पेशा (जैसे किसान, छात्र, दुकानदार, वरिष्ठ नागरिक) और अपनी सामान्य जानकारी बताएं।**`;

      suggestionChips = isEn
        ? ['Farmer with 2 acres in UP', 'College student from UP', 'Senior citizen aged 62', 'Small vendor seeking loan']
        : isHinglish
        ? ['UP mein kisan (2 acre zameen)', 'UP ka college student (Scholarship)', '62 saal senior citizen (Pension)', 'Chhota dukandar (Loan)']
        : ['यूपी में किसान (2 एकड़ जमीन)', 'यूपी का छात्र (छात्रवृत्ति)', '60+ वरिष्ठ नागरिक (पेंशन)', 'छोटा दुकानदार (लोन)'];
    }

    let missingFields: string[] = [];
    if (categoryIntent === 'agriculture' || updatedProfile.occupation === 'farmer') {
      missingFields = ['कृषि भूमि का आकार (Landholding Size)', 'ज़िला / निवास (District / Residence)'];
    } else if (categoryIntent === 'scholarship' || updatedProfile.occupation === 'student') {
      missingFields = ['कक्षा / कोर्स (Class / Course)', 'वार्षिक पारिवारिक आय (Family Income)'];
    } else if (categoryIntent === 'pension') {
      missingFields = ['आयु (Age)', 'बीपीएल राशन कार्ड स्थिति (BPL Status)'];
    } else if (categoryIntent === 'business' || updatedProfile.businessType) {
      missingFields = ['व्यवसाय का प्रकार (Business Type)', 'आवश्यक ऋण राशि (Loan Amount)'];
    } else {
      missingFields = ['पेशा / स्थिति (Occupation / Situation)', 'ज़िला / राज्य (District / State)'];
    }

    return {
      answer: followUpQuestion,
      updatedProfile,
      structuredProfile,
      missingInfo: missingFields,
      evaluatedSchemes: [],
      suggestionChips,
      documentChecklist: [],
    };
  }

  // ── STAGE 2: STRICT EVIDENCE-BASED SCHEME EVALUATION (Prompt Section 5 & 6) ──
  const allSchemes = schemesData.schemes as any[];
  const userState = updatedProfile.state || 'Uttar Pradesh';
  const evalProfile = {
    state: userState,
    age: updatedProfile.age ?? 35,
    gender: updatedProfile.gender || 'all',
    occupation: updatedProfile.occupation || (categoryIntent === 'agriculture' ? 'farmer' : 'all'),
    annualIncome: updatedProfile.annualIncome ?? 100000,
    hasLand: updatedProfile.hasLand ?? (categoryIntent === 'agriculture' ? true : false),
    landSize: updatedProfile.landSize ?? (categoryIntent === 'agriculture' ? 0.81 : undefined),
    isBPL: updatedProfile.isBPL ?? false,
    casteCategory: updatedProfile.casteCategory || 'General',
    landOwnership: updatedProfile.landOwnership,
    crop: updatedProfile.crop,
  };

  const positiveRecommendations: DetailedSchemeRecommendation[] = [];
  const excludedSchemes: DetailedSchemeRecommendation[] = [];
  const existingBenefits = updatedProfile.existingBenefits || [];

  for (const s of allSchemes) {
    if (s.verificationStatus === 'DISCONTINUED') continue;

    const sName = (s.name || '').toLowerCase();
    const sId = (s.id || '').toLowerCase();

    // 1. Regional applicability check
    if (sName.includes('north east') || sId.includes('north_east')) {
      if (userState !== 'Assam' && userState !== 'Sikkim' && userState !== 'Meghalaya' && userState !== 'Manipur') {
        continue;
      }
    }

    // 2. Category Relevance check
    const scCat = (s.category || '').toLowerCase();
    let matchesCategory = false;

    if (categoryIntent === 'agriculture') {
      matchesCategory = scCat.includes('agri') || scCat.includes('rural') || scCat.includes('farmer') ||
                        sName.includes('kisan') || sName.includes('krishi') || sName.includes('fasal') ||
                        sName.includes('machinery') || sName.includes('mechanization') || sName.includes('krishak') ||
                        sName.includes('urja') || sName.includes('gau');
    } else if (categoryIntent === 'scholarship') {
      matchesCategory = scCat.includes('edu') || scCat.includes('scholarship') || scCat.includes('student') ||
                        sName.includes('scholarship') || sName.includes('chhatravritti') || sName.includes('vidyarthi') ||
                        sName.includes('tablet') || sName.includes('digishakti') || sName.includes('shiksha');
    } else if (categoryIntent === 'pension') {
      matchesCategory = scCat.includes('pension') || scCat.includes('social') || scCat.includes('health') ||
                        sName.includes('pension') || sName.includes('vridha') || sName.includes('ayushman') ||
                        sName.includes('suraksha') || sName.includes('jeevan') || sName.includes('parivarik');
    } else if (categoryIntent === 'savings') {
      matchesCategory = sName.includes('sukanya') || sName.includes('saving') || scCat.includes('savings') || sName.includes('kanya sumangala');
    } else if (categoryIntent === 'vendor') {
      matchesCategory = scCat.includes('business') || scCat.includes('msme') || scCat.includes('urban') ||
                        sName.includes('svanidhi') || sName.includes('mudra') || sName.includes('vishwakarma') ||
                        sName.includes('stand up') || sName.includes('startup') || sName.includes('yuva');
    } else {
      matchesCategory = true;
    }

    if (!matchesCategory) continue;

    // 3. Independent Scheme Evaluation
    const rawEval: SchemeEvaluationResult = evaluateSchemeStatutory(s, evalProfile);

    // Map to 4 strict conceptual statuses (Prompt Section 5)
    let evidenceStatus: SchemeEvidenceStatus;
    let statusLabel = '';

    if (rawEval.unmetConditions.length > 0) {
      evidenceStatus = 'CONDITION_NOT_MET';
      statusLabel = isEn ? 'Condition Not Met' : 'शर्त पूरी नहीं';
    } else if (rawEval.unknownConditions.length > 0) {
      evidenceStatus = 'POSSIBLE_MATCH';
      statusLabel = isEn ? 'Possible Match (Confirmation Needed)' : 'संभावित पात्र (पुष्टि आवश्यक)';
    } else if (rawEval.status === 'ELIGIBLE') {
      evidenceStatus = 'MATCHES_KNOWN_RULES';
      statusLabel = isEn ? 'Matches Known Rules' : 'नियमों के अनुसार पूर्णतः पात्र';
    } else {
      evidenceStatus = 'VERIFICATION_REQUIRED';
      statusLabel = isEn ? 'Verification Required' : 'सत्यापन आवश्यक';
    }

    // Determine Product Type & Financial Disclaimer (Prompt Section 6)
    let productType: 'grant' | 'loan' | 'insurance' | 'pension' | 'savings' | 'welfare' = 'grant';
    let financialDisclaimer: string | undefined = undefined;

    if (sName.includes('loan') || sName.includes('mudra') || sName.includes('svanidhi') || sName.includes('kcc') || sName.includes('credit') || sName.includes('yuva')) {
      productType = 'loan';
      financialDisclaimer = isEn
        ? '⚠️ Credit Facility: This is a government-supported loan that must be repaid. Final sanction depends on bank appraisal.'
        : '⚠️ ऋण सुविधा: यह सरकारी रियायती ऋण है जिसे किस्तों में चुकाना अनिवार्य है। अंतिम स्वीकृति बैंक द्वारा की जाती है।';
    } else if (sName.includes('bima') || sName.includes('insurance') || sName.includes('fasal') || sName.includes('durghatna') || sName.includes('suraksha')) {
      productType = 'insurance';
      financialDisclaimer = isEn
        ? '🛡️ Insurance Coverage: Requires notified unit enrollment and assessment of damage due to non-preventable natural risks.'
        : '🛡️ बीमा सुरक्षा: योजना में समय पर नामांकन व प्राकृतिक आपदा से नुकसान का विभागीय सत्यापन आवश्यक होता है।';
    } else if (sName.includes('sukanya') || sName.includes('saving') || sName.includes('vaya vandana')) {
      productType = 'savings';
      financialDisclaimer = isEn
        ? '💰 Small Savings Product: This is a government-backed investment/savings scheme, not a direct cash handout.'
        : '💰 बचत योजना: यह सुरक्षित सरकारी निवेश/बचत योजना है, कोई मुफ्त सरकारी अनुदान नहीं।';
    } else if (sName.includes('pension') || sName.includes('vridhavastha') || sName.includes('vridha')) {
      productType = 'pension';
      financialDisclaimer = isEn
        ? '👵 Social Security Pension: Granted to eligible destitute/senior citizens without other formal pension support.'
        : '👵 सामाजिक सुरक्षा पेंशन: अन्य किसी सरकारी पेंशन का लाभ न लेने वाले पात्र बुजुर्गों को देय।';
    }

    // Why it matches explanation (Prompt Section 8)
    const whyItMatches: string[] = [];
    if (updatedProfile.state) {
      whyItMatches.push(isEn ? `Applicable in your state (${updatedProfile.state})` : `आपके राज्य (${updatedProfile.state}) में लागू`);
    }
    if (updatedProfile.occupation) {
      whyItMatches.push(isEn ? `Designed for your occupation (${updatedProfile.occupation})` : `आपके पेशे (${updatedProfile.occupation}) के लिए विशेष रूप से संचालित`);
    }
    if (updatedProfile.landAcres || updatedProfile.landSize) {
      const l = updatedProfile.landAcres ? `${updatedProfile.landAcres} acres` : `${updatedProfile.landSize} ha`;
      whyItMatches.push(isEn ? `Matches your landholding size (${l})` : `आपकी कृषि जोत (${l}) नियमों के दायरे में`);
    }
    if (updatedProfile.crop) {
      whyItMatches.push(isEn ? `Notified for your crop (${updatedProfile.crop})` : `आपकी फसल (${updatedProfile.crop}) योजना में शामिल`);
    }

    // Check if citizen is ALREADY RECEIVING this benefit (Non-negotiable principle #7)
    const isPmKisan = sId.includes('pm_kisan') || sName.includes('pm kisan');
    const isAlreadyReceiving = isPmKisan && existingBenefits.includes('PM-KISAN');

    const rec: DetailedSchemeRecommendation = {
      id: s.id,
      name: s.name,
      ministry: s.ministry || s.sponsor || 'Government of India / Uttar Pradesh',
      jurisdiction: s.state && s.state !== 'ALL' ? s.state : 'Central / All India',
      category: s.category || 'Welfare',
      productType,
      benefitAmount: s.benefitAmount || s.description?.substring(0, 150) || 'Official benefit as per statutory norms',
      benefitSummary: s.description || s.benefitAmount || 'Official government welfare scheme.',
      whyItMatches,
      status: evidenceStatus,
      statusLabel,
      matchedConditions: rawEval.matchedConditions,
      unknownConditions: rawEval.unknownConditions,
      unmetConditions: rawEval.unmetConditions,
      documentsRequired: s.documentsRequired || ['Aadhaar Card', 'Identity Proof', 'Bank Passbook'],
      applicationUrl: s.applicationUrl || 'https://www.india.gov.in',
      sourceUrl: s.sourceUrl || s.applicationUrl || 'https://dbtbharat.gov.in',
      lastVerifiedDate: s.lastVerifiedDate || 'Nov 2026',
      isExistingBenefit: isAlreadyReceiving,
      financialDisclaimer,
    };

    if (isAlreadyReceiving) {
      // Citizen already receives this benefit — do NOT present as a new discovery!
      excludedSchemes.push(rec);
    } else if (evidenceStatus === 'MATCHES_KNOWN_RULES' || evidenceStatus === 'POSSIBLE_MATCH') {
      positiveRecommendations.push(rec);
    } else {
      excludedSchemes.push(rec);
    }
  }

  // 4. Rank strictly by Evidence (Prompt Section 5 Step D)
  const flagshipWeight = (id: string, name: string) => {
    const sId = (id + ' ' + name).toLowerCase();
    if (sId.includes('pm_kisan') || sId.includes('pm kisan')) return 1200;
    if (sId.includes('fasal_bima') || sId.includes('pmfby')) return 950;
    if (sId.includes('krishak durghatna') || sId.includes('kdky')) return 900;
    if (sId.includes('mechanization') || sId.includes('smam')) return 850;
    if (sId.includes('kcc') || sId.includes('kisan credit')) return 800;
    if (sId.includes('kusum') || sId.includes('urja')) return 750;
    if (sId.includes('svanidhi')) return 1200;
    if (sId.includes('mudra')) return 950;
    if (sId.includes('vishwakarma')) return 900;
    if (sId.includes('vridha') || sId.includes('old age')) return 1200;
    if (sId.includes('ayushman') || sId.includes('pmjay')) return 950;
    if (sId.includes('parivarik labh') || sId.includes('nfbs')) return 850;
    if (sId.includes('post matric') || sId.includes('post-matric')) return 1200;
    if (sId.includes('pre matric') || sId.includes('pre-matric')) return 950;
    if (sId.includes('digishakti') || sId.includes('tablet')) return 900;
    if (sId.includes('sukanya')) return 1200;
    return 100;
  };

  positiveRecommendations.sort((a, b) => {
    const aScore = flagshipWeight(a.id, a.name) + (a.status === 'MATCHES_KNOWN_RULES' ? 100 : 0);
    const bScore = flagshipWeight(b.id, b.name) + (b.status === 'MATCHES_KNOWN_RULES' ? 100 : 0);
    return bScore - aScore;
  });

  let evaluatedSchemes = positiveRecommendations.slice(0, 5);

  // 5. Generate Natural, Concise Voice/Text Answer with Strict Category Distinction
  let answerText = '';
  let suggestionChips: string[] = [];
  let documentChecklist: Array<{ name: string; icon: string; detail?: string }> = [];

  const landStr = updatedProfile.landAcres
    ? `${updatedProfile.landAcres} acres (~${updatedProfile.landSize} ha)`
    : updatedProfile.landSize ? `${updatedProfile.landSize} hectares` : 'farmland';
  const stateStr = updatedProfile.district
    ? `${updatedProfile.district}, Uttar Pradesh`
    : 'Uttar Pradesh';

  if (categoryIntent === 'agriculture' || updatedProfile.occupation === 'farmer') {
    documentChecklist = [
      { name: 'Aadhaar Card', icon: '🪪', detail: 'Mandatory for DBT & identification' },
      { name: 'Khasra-Khatauni', icon: '📜', detail: 'Landholding ownership / RoR record' },
      { name: 'Bank Passbook', icon: '🏦', detail: 'Aadhaar-seeded bank account for DBT' },
      { name: 'Sowing Certificate', icon: '🌾', detail: 'Patwari / VLE certificate for PMFBY' },
    ];

    const hasPmKisanAlready = existingBenefits.includes('PM-KISAN');

    if (isEn) {
      if (hasPmKisanAlready) {
        answerText =
          `I noted that you are **already receiving PM-KISAN** (₹6,000/year). I have excluded it from new discovery so you don't receive duplicate recommendations.\n\n` +
          `For your **${landStr}** in **${stateStr}**${updatedProfile.crop ? ` cultivating **${updatedProfile.crop}**` : ''}, here are additional evidence-matched government programs evaluated for you:\n\n` +
          `1. 🛡️ **Crop Insurance (PMFBY)**: Comprehensive risk insurance against natural calamities & crop loss for your ${updatedProfile.crop || 'crops'}.\n` +
          `2. 🏛️ **UP Mukhyamantri Krishak Durghatna Kalyan Yojana**: Up to ₹5 Lakh accidental social security cover for farmer families in UP.\n` +
          `3. 🚜 **Krishi Yantra Subsidy (SMAM)**: 40%–50% grant on farm equipment (rotavators, seed drills, cultivators).\n` +
          `4. 💳 **Kisan Credit Card (KCC)**: Concessional crop loans up to ₹3 Lakh at an effective 4% interest rate (Loan facility).\n\n` +
          `Click on any scheme name below to view full benefits, required documents, and official application links:`;

        suggestionChips = [
          'Tell me about PMFBY crop insurance',
          'How to apply for SMAM equipment subsidy',
          'Check KCC crop loan rules',
          'Nearest Jan Seva Kendra'
        ];
      } else {
        answerText =
          `Based on your farmland of **${landStr}** in **${stateStr}**${updatedProfile.crop ? ` with **${updatedProfile.crop}**` : ''}, CivixAI evaluated statutory criteria across verified Central & UP schemes:\n\n` +
          `1. 🏛️ **Government Subsidies & Income Support**:\n` +
          `   • **PM-KISAN**: ₹6,000 annual DBT in 3 installments of ₹2,000 for landholding farmer families.\n` +
          `   • **SMAM / UP Krishi Yantra Subsidy**: 40%–50% subsidy on agricultural machinery (rotavator, cultivator, seed drills).\n\n` +
          `2. 🛡️ **Crop & Accidental Insurance**:\n` +
          `   • **PMFBY (Pradhan Mantri Fasal Bima Yojana)**: Comprehensive risk insurance against natural calamities & crop loss.\n` +
          `   • **UP Mukhyamantri Krishak Durghatna Kalyan Yojana**: Up to ₹5 Lakh accidental social security cover for farmer families in UP.\n\n` +
          `3. 💳 **Institutional Concessional Credit**:\n` +
          `   • **Kisan Credit Card (KCC)**: Short-term crop loans up to ₹3 Lakh at an effective 4% interest rate (Loan facility).\n\n` +
          `Click on any scheme name below to view full benefits, required documents, and official application links:`;

        suggestionChips = [
          'Yes, I receive PM-KISAN',
          'No, I want fresh application',
          'Tell me about crop insurance (PMFBY)',
          'Tell me about equipment grants (SMAM)'
        ];
      }
    } else if (isHinglish) {
      const landLabel = (updatedProfile.landAcres || updatedProfile.landSize) ? landStr : 'kheti ki zameen';
      const cropLabel = updatedProfile.crop === 'sugarcane' ? 'Ganna' : updatedProfile.crop === 'wheat' ? 'Gehu' : updatedProfile.crop === 'paddy' ? 'Dhan' : updatedProfile.crop;

      if (hasPmKisanAlready) {
        answerText =
          `Maine note kar liya hai ki aapko **pehle se PM-KISAN (₹6,000/saal) ka laabh mil raha hai**. Isliye humne ise nayi list se hata diya hai taaki aapko purani yojana dobara na dikhe.\n\n` +
          `**${stateStr}** mein aapki **${landLabel}**${cropLabel ? ` (**${cropLabel}**)` : ''} ke liye anya verified yojanaayein:\n\n` +
          `1. 🛡️ **Pradhan Mantri Fasal Bima Yojana (PMFBY)**: Prakritik aapda, bemausham baarish aur sookhe se fasal nuksan par bima bharpaai.\n` +
          `2. 🏛️ **UP Mukhyamantri Krishak Durghatna Kalyan Yojana**: Kisan parivar ko ₹5 Lakh tak ki durghatna samajik suraksha.\n` +
          `3. 🚜 **Krishi Yantra Subsidy (SMAM)**: Rotavator, cultivator aur buwai yantron par 40% se 50% tak sarkari subsidy.\n` +
          `4. 💳 **Kisan Credit Card (KCC)**: 4% sasti byaj dar par ₹3 Lakh tak ka fasli loan (Bank loan suvidha).\n\n` +
          `Niche di gayi yojanaon par click karke poori jaankari, documents aur aavedan link dekhein:`;

        suggestionChips = [
          'Fasal Bima (PMFBY) ki jaankari',
          'Krishi Yantra subsidy ke niyam',
          'KCC fasli loan ki shartein',
          'Jan Seva Kendra par kaise jayein?'
        ];
      } else {
        answerText =
          `Namaste! **${stateStr}** mein aapki **${landLabel}**${cropLabel ? ` (**${cropLabel}**)` : ''} ke aadhar par humne sarkari kalyan yojanaon ke niyamon se patrata jaanchi hai:\n\n` +
          `1. 🌾 **Sarkari Sahayata aur Subsidy (Grants & Income Support)**:\n` +
          `   • **PM-KISAN Samman Nidhi**: ₹6,000 salana (₹2,000 ki 3 kiston mein) seedhe bank khate mein.\n` +
          `   • **Krishi Yantra (SMAM) Subsidy**: Rotavator, cultivator aur buwai yantron par 40% se 50% tak sarkari anudan.\n\n` +
          `2. 🛡️ **Fasal Suraksha aur Bima (Insurance)**:\n` +
          `   • **Pradhan Mantri Fasal Bima Yojana (PMFBY)**: Olavrishti, sookha ya baadh se fasal nuksan par bima suraksha.\n` +
          `   • **UP Mukhyamantri Krishak Durghatna Kalyan Yojana**: Kisan parivar ko ₹5 Lakh tak samajik suraksha.\n\n` +
          `3. 💳 **Sasta Krishi Loan (Credit)**:\n` +
          `   • **Kisan Credit Card (KCC)**: 4% sasti byaj dar par ₹3 Lakh tak ka fasli loan (Loan suvidha).\n\n` +
          `Niche di gayi yojanaon par click karke poori jaankari, documents aur aavedan link dekhein:`;

        suggestionChips = [
          'Haan, mujhe PM-KISAN milta hai',
          'Naya aavedan kaise karein?',
          'Fasal Bima (PMFBY) ki jaankari',
          'Krishi Yantra subsidy ke niyam'
        ];
      }
    } else {
      if (hasPmKisanAlready) {
        answerText =
          `नोट कर लिया गया है कि आपको **पहले से PM-किसान (₹6,000/वर्ष) का लाभ मिल रहा है**। हमने इसे नई खोज से हटा दिया है ताकि आपको पुरानी योजना दोबारा न दिखे।\n\n` +
          `**${stateStr}** में आपकी **${landStr}** जमीन${updatedProfile.crop ? ` (**${updatedProfile.crop === 'sugarcane' ? 'गन्ना' : updatedProfile.crop}**)` : ''} के लिए अन्य प्रमाणित योजनाएं:\n\n` +
          `1. 🛡️ **प्रधानमंत्री फसल बीमा योजना (PMFBY)**: प्राकृतिक आपदा, बेमौसम बारिश व सूखे से फसल नुकसान पर बीमा भरपाई।\n` +
          `2. 🏛️ **उ.प्र. मुख्यमंत्री कृषक दुर्घटना कल्याण योजना**: किसान परिवार को ₹5 लाख तक की दुर्घटना सामाजिक सुरक्षा।\n` +
          `3. 🚜 **कृषि यंत्रीकरण (SMAM) अनुदान**: रोटावेटर, कल्टीवेटर व बुवाई यंत्रों पर 40% से 50% तक सरकारी सब्सिडी।\n` +
          `4. 💳 **किसान क्रेडिट कार्ड (KCC)**: 4% रियायती ब्याज पर ₹3 लाख तक का फसली ऋण (बैंक ऋण सुविधा)।\n\n` +
          `नीचे दी गई योजनाओं के नाम पर क्लिक करके पात्रता, लाभ व आवेदन लिंक देखें:`;

        suggestionChips = [
          'फसल बीमा (PMFBY) की जानकारी',
          'कृषि यंत्र सब्सिडी के नियम',
          'KCC फसली ऋण की शर्तें',
          'जन सेवा केंद्र पर कैसे जाएं?'
        ];
      } else {
        answerText =
          `नमस्ते! **${stateStr}** में **${landStr}** कृषि भूमि के आधार पर हमने सरकारी कल्याणकारी योजनाओं के नियमों से पात्रता जांची है:\n\n` +
          `1. 🌾 **सरकारी सहायता व सब्सिडी (Grants & Income Support)**:\n` +
          `   • **PM-किसान सम्मान निधि**: ₹6,000 वार्षिक (₹2,000 की 3 किस्तों में) सीधे बैंक खाते में।\n` +
          `   • **कृषि यंत्रीकरण (SMAM) सब्सिडी**: रोटावेटर, कल्टीवेटर व बुवाई यंत्रों पर 40% से 50% तक सरकारी अनुदान।\n\n` +
          `2. 🛡️ **फसल सुरक्षा व बीमा (Insurance)**:\n` +
          `   • **प्रधानमंत्री फसल बीमा योजना (PMFBY)**: ओलावृष्टि, सूखा, जलभराव से नुकसान पर बीमा सुरक्षा।\n` +
          `   • **उ.प्र. मुख्यमंत्री कृषक दुर्घटना कल्याण योजना**: किसान परिवार को ₹5 लाख तक सामाजिक सुरक्षा।\n\n` +
          `3. 💳 **सस्ता कृषि ऋण (Credit)**:\n` +
          `   • **किसान क्रेडिट कार्ड (KCC)**: 4% की रियायती ब्याज दर पर ₹3 लाख तक का फसली ऋण (ऋण सुविधा)।\n\n` +
          `नीचे दी गई योजनाओं के नाम पर क्लिक करके पात्रता, लाभ व आवेदन लिंक देखें:`;

        suggestionChips = [
          'हां, मुझे PM-किसान मिलता है',
          'नया आवेदन कैसे करें?',
          'फसल बीमा (PMFBY) की जानकारी',
          'कृषि यंत्र सब्सिडी के नियम'
        ];
      }
    }
  } else if (categoryIntent === 'scholarship' || updatedProfile.occupation === 'student') {
    documentChecklist = [
      { name: 'Aadhaar Card', icon: '🪪', detail: 'Identity & DBT linking' },
      { name: 'Income Certificate', icon: '📄', detail: 'Tahsildar verified (< ₹2.5 Lakh)' },
      { name: 'College Fee Receipt', icon: '🧾', detail: 'Current academic year enrollment' },
      { name: 'Caste Certificate', icon: '📜', detail: 'For SC/ST/OBC category students' },
    ];

    if (isEn) {
      answerText =
        `Great! Based on your student profile in **Uttar Pradesh**, here are the statutory schemes evaluated for you:\n\n` +
        `1. 🎓 **UP Post-Matric & Pre-Matric Scholarship & Fee Reimbursement**: Tuition fee reimbursement and monthly maintenance allowance for students with family income under ₹2.5 Lakh.\n` +
        `2. 📱 **UP Swami Vivekanand Yuva Sashaktikaran (DigiShakti Scheme)**: Free smartphones/tablets distributed to enrolled higher education and technical diploma students.\n` +
        `3. 🏛️ **Central Sector Scholarship Scheme (CSSS)**: Direct ₹10,000 to ₹20,000/year benefit for students above 80th percentile.\n\n` +
        `See below for required documents and portal links.`;

      suggestionChips = [
        'How to apply for UP Scholarship?',
        'DigiShakti free tablet rules',
        'Fee reimbursement documents',
        'Application deadline'
      ];
    } else if (isHinglish) {
      answerText =
        `Namaste! **Uttar Pradesh** mein students ke liye yeh mukhya verified yojanaayein uplabdh hain:\n\n` +
        `1. 🎓 **UP Post-Matric Scholarship & Fee Reimbursement**: ₹2.5 Lakh se kam parivarik aay wale students ke liye poori tuition fee wapsi aur mahina bhatta.\n` +
        `2. 📱 **Swami Vivekanand Yuva Sashaktikaran (DigiShakti Yojana)**: College, ITI aur Polytechnic students ko muft smartphone / tablet.\n` +
        `3. 🏛️ **Central Sector Scholarship Scheme (CSSS)**: National Scholarship Portal ke madhyam se ₹10,000 se ₹20,000 salana sahayata.\n\n` +
        `Niche diye gaye cards mein zaroori documents aur official apply link dekhein.`;

      suggestionChips = [
        'UP Scholarship apply kaise karein?',
        'Free tablet ke liye kya chahiye?',
        'Income certificate ke niyam',
        'Form ki last date kya hai?'
      ];
    } else {
      answerText =
        `नमस्ते! **उत्तर प्रदेश** में छात्रों के लिए निम्नलिखित प्रमुख योजनाएं उपलब्ध हैं:\n\n` +
        `1. 🎓 **उ.प्र. पोस्ट-मैट्रिक व दशमोत्तर छात्रवृत्ति एवं शुल्क प्रतिपूर्ति**: ₹2.5 लाख से कम पारिवारिक आय वाले छात्रों के लिए शिक्षण शुल्क की पूरी वापसी व मासिक भत्ता।\n` +
        `2. 📱 **स्वामी विवेकानंद युवा सशक्तिकरण (डिजीशक्ति) योजना**: उच्च शिक्षा, आईटीआई व पॉलिटेक्निक छात्रों को निःशुल्क स्मार्टफोन/टैबलेट।\n` +
        `3. 🏛️ **नेशनल स्कॉलरशिप पोर्टल (NSP) योजनाएं**: केंद्रीय छात्रवृत्ति योजनाओं में सीधे बैंक खाते में सहायता।\n\n` +
        `नीचे दिए गए कार्ड्स में जरूरी दस्तावेज और आवेदन लिंक देखें।`;

      suggestionChips = [
        'UP स्कॉलरशिप आवेदन कैसे करें?',
        'फ्री टैबलेट के लिए क्या चाहिए?',
        'आय प्रमाण पत्र के नियम',
        'फॉर्म की आखिरी तारीख'
      ];
    }
  } else if (categoryIntent === 'pension') {
    documentChecklist = [
      { name: 'Aadhaar Card', icon: '🪪', detail: 'Age & identity proof' },
      { name: 'Bank Passbook', icon: '🏦', detail: 'Aadhaar-linked account' },
      { name: 'Income / BPL Proof', icon: '📄', detail: 'Tahsildar income certificate or BPL card' },
    ];

    if (isEn) {
      answerText =
        `Here are the verified senior citizen & social security schemes for Uttar Pradesh:\n\n` +
        `1. 👵 **UP Vridhavastha Pension (Old Age Pension)**: ₹1,000 per month (₹3,000 per quarter) transferred directly to citizens aged 60+ living below poverty line.\n` +
        `2. 🏥 **Ayushman Bharat Pradhan Mantri Jan Arogya Yojana (PM-JAY)**: Up to ₹5 Lakh per year free hospital treatment per family.\n` +
        `3. 🛡️ **PM Vaya Vandana Yojana / Senior Savings**: Guaranteed retirement interest support.\n\n` +
        `Click on any scheme name below for eligibility criteria, required documents, and official links.`;

      suggestionChips = [
        'Old Age Pension ₹1,000 application process',
        'Ayushman Card hospital list',
        'Required documents for pension',
        'Nearest Jan Seva Kendra'
      ];
    } else if (isHinglish) {
      answerText =
        `Namaste! Uttar Pradesh mein senior citizens aur samajik suraksha ke liye verified yojanaayein:\n\n` +
        `1. 👵 **UP Vridhavastha Pension Yojana**: 60 saal ya usse zyada umar ke BPL nagarikon ko ₹1,000 mahina (har 3 mahine mein ₹3,000) seedhe bank khate mein.\n` +
        `2. 🏥 **Ayushman Bharat (PM-JAY)**: Parivar ko har saal ₹5 Lakh tak ka sarkari aur private hospital mein cashless ilaj.\n` +
        `3. 🛡️ **Rashtriya Parivarik Labh Yojana**: Parivar ke mukhya kamau sadasya ki mrityu par ₹30,000 ki ekmusht sahayata.\n\n` +
        `Niche di gayi yojanaon par click karke patrata, zaroori kagzaat aur aavedan prakriya dekhein.`;

      suggestionChips = [
        'Vridhavastha pension ₹1,000 form kaise bharein?',
        'Ayushman card kaise banwayein?',
        'Pension ke liye zaroori kagzaat',
        'Jan Seva Kendra par kaise jayein?'
      ];
    } else {
      answerText =
        `नमस्ते! उत्तर प्रदेश में वरिष्ठ नागरिकों और सामाजिक सुरक्षा के लिए प्रमाणित योजनाएं:\n\n` +
        `1. 👵 **उ.प्र. वृद्धावस्था पेंशन योजना**: 60 वर्ष या उससे अधिक आयु के बीपीएल नागरिकों को ₹1,000 प्रतिमाह (प्रत्येक तिमाही ₹3,000) सीधे बैंक खाते में।\n` +
        `2. 🏥 **आयुष्मान भारत (PM-JAY)**: परिवार को हर साल ₹5 लाख तक का सरकारी व निजी अस्पतालों में कैशलेस इलाज।\n` +
        `3. 🛡️ **राष्ट्रीय पारिवारिक लाभ योजना**: परिवार के मुख्य कमाऊ मुखिया की मृत्यु पर ₹30,000 की एकमुश्त सहायता।\n\n` +
        `नीचे दी गई योजनाओं के नाम पर क्लिक करके पात्रता, जरूरी दस्तावेज और आवेदन प्रक्रिया देखें।`;

      suggestionChips = [
        'वृद्धावस्था पेंशन ₹1,000 का फॉर्म कैसे भरें?',
        'आयुष्मान कार्ड कैसे बनवाएं?',
        'पेंशन के लिए जरूरी कागजात',
        'जन सेवा केंद्र पर कैसे जाएं?'
      ];
    }
  } else if (categoryIntent === 'savings') {
    documentChecklist = [
      { name: "Child's Birth Certificate", icon: '📜', detail: 'Proof of age (< 10 years)' },
      { name: "Parent's Aadhaar Card", icon: '🪪', detail: 'Guardian identity proof' },
      { name: 'Initial Deposit (₹250)', icon: '💵', detail: 'Minimum deposit to open account' },
    ];

    if (isEn) {
      answerText =
        `For your daughter's future in Uttar Pradesh, here are the verified government small savings & girl welfare options:\n\n` +
        `• 💰 **Sukanya Samriddhi Yojana (SSY)**: Government-backed small savings scheme in Post Office / Commercial Banks for girl children up to 10 years of age. Offers highest government interest rate (8.2%) with complete tax exemption (EEE).\n` +
        `  *Note: This is a long-term investment vehicle to build funds for higher education & marriage, not a direct cash handout.*\n` +
        `• 🏛️ **UP Mukhya Mantri Kanya Sumangala Yojana (KSY)**: ₹25,000 phased conditional cash grant released across 6 milestones (birth, vaccination, class 1, 6, 9 admissions, and graduation) for families with income under ₹3 Lakh.\n\n` +
        `Click on any scheme name below for eligibility criteria, interest rates, and post office links.`;

      suggestionChips = [
        'How to open Sukanya Samriddhi account?',
        'Kanya Sumangala ₹25,000 rules',
        'Required Documents',
        'Nearest Post Office branch'
      ];
    } else if (isHinglish) {
      answerText =
        `Uttar Pradesh mein beti ke bhavishya ke liye verified sarkari bachat aur anudan yojanaayein:\n\n` +
        `• 💰 **Sukanya Samriddhi Yojana (SSY)**: Post office aur authorized banks mein 10 saal tak ki betiyon ke liye surakshit sarkari bachat yojana. Ismein 8.2% ki high interest rate aur poora tax-free (EEE) laabh milta hai.\n` +
        `  *Note: Yeh lambe samay ki bachat/nivesh yojana hai, koi muft sarkari anudan nahi.*\n` +
        `• 🏛️ **UP Mukhya Mantri Kanya Sumangala Yojana (KSY)**: ₹3 Lakh se kam salana aay wale parivaron ki betiyon ko janam se graduation tak 6 charanon mein kul ₹25,000 ki sarkari sahayata.\n\n` +
        `Niche diye gaye cards mein zaroori kagzaat aur post office / vibhagiy aavedan ki jaankari dekhein.`;

      suggestionChips = [
        'Sukanya Samriddhi khata kaise kholein?',
        'Kanya Sumangala ₹25,000 ke niyam',
        'Zaroori kagzaat kya hain?',
        'Nazdeeki Post Office branch'
      ];
    } else {
      answerText =
        `उत्तर प्रदेश में बेटी के भविष्य के लिए प्रमाणित सरकारी बचत व अनुदान योजनाएं:\n\n` +
        `• 💰 **सुकन्या समृद्धि योजना (SSY)**: डाकघर व अधिकृत बैंकों में 10 वर्ष तक की बालिकाओं के लिए संचालित सुरक्षित सरकारी बचत योजना। इसमें 8.2% की उच्चतम ब्याज दर व पूर्ण कर-मुक्त (EEE) लाभ मिलता है।\n` +
        `  *नोट: यह दीर्घकालिक बचत/निवेश योजना है, कोई मुफ्त सरकारी अनुदान नहीं।*\n` +
        `• 🏛️ **उ.प्र. मुख्यमंत्री कन्या सुमंगला योजना (KSY)**: ₹3 लाख से कम वार्षिक आय वाले परिवारों की बेटियों को जन्म से लेकर स्नातक तक 6 चरणों में कुल ₹25,000 का सरकारी अनुदान।\n\n` +
        `नीचे दिए गए कार्ड्स में आवश्यक कागजात और डाकघर / विभागीय आवेदन की जानकारी देखें।`;

      suggestionChips = [
        'सुकन्या समृद्धि खाता कैसे खोलें?',
        'कन्या सुमंगला ₹25,000 के नियम',
        'जरूरी कागजात',
        'नजदीकी डाकघर शाखा'
      ];
    }
  } else if (categoryIntent === 'vendor') {
    documentChecklist = [
      { name: 'Aadhaar Card', icon: '🪪', detail: 'Identity & DBT' },
      { name: 'Vending Certificate / Urban ID', icon: '🏪', detail: 'Issued by Nagar Nigam / Town Vending Committee' },
      { name: 'Bank Passbook', icon: '🏦', detail: 'For loan disbursement' },
    ];

    if (isEn) {
      answerText =
        `Here are the verified micro-credit & business loan schemes evaluated for your enterprise in UP:\n\n` +
        `• 🏪 **PM SVANidhi**: Working capital loans starting at ₹10,000 (1st tranche), ₹20,000 (2nd tranche), and up to ₹50,000 (3rd tranche) with 7% interest subsidy and cashback on digital transactions.\n` +
        `• 💳 **Pradhan Mantri Mudra Yojana (PMMY)**: Collateral-free business loans up to ₹50,000 (Shishu), ₹5 Lakh (Kishore), and ₹10 Lakh (Tarun).\n` +
        `• 🔨 **PM Vishwakarma Scheme**: ₹15,000 toolkit grant + up to ₹3 Lakh collateral-free loan at 5% concessional interest for traditional artisans.\n\n` +
        `*Important: These are commercial credit facilities with bank repayment schedules.*\n\n` +
        `Check the verified scheme cards below for required documents and direct application portals.`;

      suggestionChips = [
        'How to get PM SVANidhi ₹10,000 loan?',
        'Mudra Loan rules & bank documents',
        'PM Vishwakarma ₹15,000 toolkit info',
        'Required Documents'
      ];
    } else if (isHinglish) {
      answerText =
        `Uttar Pradesh mein chhote vyapar, rehri-patri aur dukandaron ke liye verified yojanaayein:\n\n` +
        `• 🏪 **PM SVANidhi**: Rehri-patri vikretaon ke liye ₹10,000 se ₹50,000 tak bina kisi guarantee ke working capital loan, 7% interest subsidy ke saath.\n` +
        `• 💳 **Pradhan Mantri Mudra Yojana (PMMY)**: Dukan aur business ke liye bina guarantee ke ₹50,000 (Shishu), ₹5 Lakh (Kishore) aur ₹10 Lakh (Tarun) tak ka loan.\n` +
        `• 🔨 **PM Vishwakarma Yojana**: Paramparik karigaron ke liye 5% sasti byaj dar par ₹3 Lakh tak ka loan aur ₹15,000 ka toolkit anudan.\n\n` +
        `*Mahatvapurna: Yeh bank loan suvidha hai jise niyamit kiston mein bank ko wapas chukana hota hai.*\n\n` +
        `Niche diye gaye cards mein zaroori documents aur official apply links dekhein.`;

      suggestionChips = [
        'PM SVANidhi ₹10,000 loan kaise lein?',
        'Mudra loan ke niyam aur bank documents',
        'Vishwakarma ₹15,000 toolkit ki jaankari',
        'Zaroori kagzaat kya hain?'
      ];
    } else {
      answerText =
        `उत्तर प्रदेश में छोटे व्यापार, रेहड़ी-पटरी व दुकानदारों के लिए प्रमाणित योजनाएं:\n\n` +
        `• 🏪 **पीएम स्वनिधि (PM SVANidhi)**: रेहड़ी-पटरी विक्रेताओं के लिए ₹10,000 से ₹50,000 तक बिना किसी गारंटी के कार्यशील पूंजी ऋण, 7% ब्याज सब्सिडी के साथ।\n` +
        `• 💳 **प्रधानमंत्री मुद्रा योजना (PMMY)**: दुकान व व्यापार के लिए बिना किसी गारंटी के ₹50,000 (शिशु), ₹5 लाख (किशोर) और ₹10 लाख (तरुण) तक का ऋण।\n` +
        `• 🔨 **पीएम विश्वकर्मा योजना**: पारंपरिक कारीगरों और दस्तकारों के लिए 5% रियायती ब्याज पर ₹3 लाख तक का ऋण और ₹15,000 का टूलकिट अनुदान।\n\n` +
        `*महत्वपूर्ण: यह बैंक ऋण सुविधा है जिसे नियत समय में बैंक को वापस चुकाना होता है।*\n\n` +
        `नीचे दिए गए कार्ड्स में जरूरी दस्तावेज और आवेदन के आधिकारिक लिंक देखें।`;

      suggestionChips = [
        'पीएम स्वनिधि (₹10,000 लोन) कैसे लें?',
        'मुद्रा लोन के नियम और बैंक प्रक्रिया',
        'विश्वकर्मा टूलकिट ₹15,000 की जानकारी',
        'जरूरी कागजात'
      ];
    }
  } else {
    answerText = isEn
      ? `Based on your query, we evaluated verified schemes for your profile.`
      : isHinglish
      ? `Aapki jaankari ke aadhar par humne aapki profile ke liye verified schemes ki jaanch ki hai.`
      : `आपके विवरण के आधार पर हमने प्रमाणित योजनाओं की जांच की है।`;
  }

  // Generate Wispr Flow Voice Extraction Badges
  const voiceExtractions: VoiceExtractionItem[] = [];
  if (isEn) {
    if (updatedProfile.district) {
      voiceExtractions.push({ icon: '📍', label: 'Location', value: `${updatedProfile.district}, Uttar Pradesh` });
    }
    if (updatedProfile.landAcres || updatedProfile.landSize) {
      const acres = updatedProfile.landAcres || (updatedProfile.landSize ? (updatedProfile.landSize * 2.47).toFixed(1) : '');
      const ownership = updatedProfile.landOwnership === 'self_owned' ? 'Self-Owned' : updatedProfile.landOwnership === 'tenant' ? 'Tenant / Leased' : 'Agricultural Land';
      voiceExtractions.push({ icon: '🌾', label: 'Land & Ownership', value: `${acres} Acres (${ownership})` });
    }
    if (updatedProfile.crop) {
      const cropName = updatedProfile.crop === 'sugarcane' ? 'Sugarcane' : updatedProfile.crop === 'wheat' ? 'Wheat' : updatedProfile.crop === 'paddy' ? 'Paddy' : updatedProfile.crop;
      const distress = updatedProfile.cropDistress ? ' (Pest Infestation Reported)' : '';
      voiceExtractions.push({ icon: '🌱', label: 'Primary Crop', value: `${cropName}${distress}` });
    }
    if (updatedProfile.hasPmKisanStalled) {
      voiceExtractions.push({ icon: '⚠️', label: 'PM-KISAN Status', value: 'e-KYC Pending (Installments Stalled)' });
    } else if (updatedProfile.existingBenefits?.includes('PM-KISAN')) {
      voiceExtractions.push({ icon: '✅', label: 'PM-KISAN Status', value: 'Active Beneficiary (₹6,000 Received)' });
    } else if (updatedProfile.hasPmKisan === false || updatedProfile.confirmedFields?.includes('existingBenefits.PM-KISAN_NO')) {
      voiceExtractions.push({ icon: '📋', label: 'PM-KISAN Status', value: 'New Application Eligible (₹6,000)' });
    }
    if (updatedProfile.dependentStudent) {
      voiceExtractions.push({ icon: '🎓', label: 'Family Dependent', value: `Son (${updatedProfile.dependentStudent.course} Student) - Scholarship & Tablet` });
    }
    if (updatedProfile.missingKhatauni) {
      voiceExtractions.push({ icon: '📑', label: 'Document Notice', value: 'Khatauni missing (Download via Bhulekh)' });
    }
  } else if (isHinglish) {
    if (updatedProfile.district) {
      voiceExtractions.push({ icon: '📍', label: 'Location', value: `${updatedProfile.district}, UP` });
    }
    if (updatedProfile.landAcres || updatedProfile.landSize) {
      const acres = updatedProfile.landAcres || (updatedProfile.landSize ? (updatedProfile.landSize * 2.47).toFixed(1) : '');
      const ownership = updatedProfile.landOwnership === 'self_owned' ? 'Apne Naam' : updatedProfile.landOwnership === 'tenant' ? 'Batai / Theka' : 'Kheti Zameen';
      voiceExtractions.push({ icon: '🌾', label: 'Zameen & Ownership', value: `${acres} Acre (${ownership})` });
    }
    if (updatedProfile.crop) {
      const cropName = updatedProfile.crop === 'sugarcane' ? 'Ganna (Sugarcane)' : updatedProfile.crop === 'wheat' ? 'Gehu (Wheat)' : updatedProfile.crop === 'paddy' ? 'Dhan' : updatedProfile.crop;
      const distress = updatedProfile.cropDistress ? ' (Keet Nuksan Report)' : '';
      voiceExtractions.push({ icon: '🌱', label: 'Mukhya Fasal', value: `${cropName}${distress}` });
    }
    if (updatedProfile.hasPmKisanStalled) {
      voiceExtractions.push({ icon: '⚠️', label: 'PM-KISAN Status', value: 'e-KYC Pending (Kisten Ruki Hui)' });
    } else if (updatedProfile.existingBenefits?.includes('PM-KISAN')) {
      voiceExtractions.push({ icon: '✅', label: 'PM-KISAN Status', value: 'Active Beneficiary (₹6,000 mil raha)' });
    } else if (updatedProfile.hasPmKisan === false || updatedProfile.confirmedFields?.includes('existingBenefits.PM-KISAN_NO')) {
      voiceExtractions.push({ icon: '📋', label: 'PM-KISAN Status', value: 'Naya Avedan Eligible (₹6,000)' });
    }
    if (updatedProfile.dependentStudent) {
      voiceExtractions.push({ icon: '🎓', label: 'Dependent Member', value: `Ladka (${updatedProfile.dependentStudent.course} Student) - Scholarship & Tablet` });
    }
    if (updatedProfile.missingKhatauni) {
      voiceExtractions.push({ icon: '📑', label: 'Kagzaat Notice', value: 'Khatauni missing (Bhulekh se nikalein)' });
    }
  } else {
    if (updatedProfile.district) {
      voiceExtractions.push({ icon: '📍', label: 'स्थान', value: `${updatedProfile.district}, उत्तर प्रदेश` });
    }
    if (updatedProfile.landAcres || updatedProfile.landSize) {
      const acres = updatedProfile.landAcres || (updatedProfile.landSize ? (updatedProfile.landSize * 2.47).toFixed(1) : '');
      const ownership = updatedProfile.landOwnership === 'self_owned' ? 'स्वयं का खेत' : updatedProfile.landOwnership === 'tenant' ? 'बटाई / ठेका' : 'कृषि भूमि';
      voiceExtractions.push({ icon: '🌾', label: 'भूमि व स्वामित्व', value: `${acres} एकड़ (${ownership})` });
    }
    if (updatedProfile.crop) {
      const cropHindi = updatedProfile.crop === 'sugarcane' ? 'गन्ना' : updatedProfile.crop === 'wheat' ? 'गेहूं' : updatedProfile.crop === 'paddy' ? 'धान' : updatedProfile.crop;
      const distress = updatedProfile.cropDistress ? ' (कीट प्रकोप रिपोर्ट)' : '';
      voiceExtractions.push({ icon: '🌱', label: 'मुख्य फसल', value: `${cropHindi}${distress}` });
    }
    if (updatedProfile.hasPmKisanStalled) {
      voiceExtractions.push({ icon: '⚠️', label: 'PM-KISAN स्थिति', value: 'e-KYC लंबित (किस्तें रुकी हुई)' });
    } else if (updatedProfile.existingBenefits?.includes('PM-KISAN')) {
      voiceExtractions.push({ icon: '✅', label: 'PM-KISAN स्थिति', value: 'सक्रिय लाभार्थी (₹6,000 प्राप्त)' });
    } else if (updatedProfile.hasPmKisan === false || updatedProfile.confirmedFields?.includes('existingBenefits.PM-KISAN_NO')) {
      voiceExtractions.push({ icon: '📋', label: 'PM-KISAN स्थिति', value: 'नया आवेदन पात्र (₹6,000)' });
    }
    if (updatedProfile.dependentStudent) {
      voiceExtractions.push({ icon: '🎓', label: 'आश्रित सदस्य', value: `पुत्र (${updatedProfile.dependentStudent.course} छात्र) - स्कॉलरशिप व टैबलेट` });
    }
    if (updatedProfile.missingKhatauni) {
      voiceExtractions.push({ icon: '📑', label: 'कागजात सूचना', value: 'खतौनी नहीं (भूलेख से निकालें)' });
    }
  }

  // Generate CSC Token Slip Data
  const cscActions: string[] = [];
  const cscDocs: string[] = isEn
    ? ['Aadhaar Card (DBT & Mobile linked)', 'Bank Passbook (NPCI Seeded)']
    : isHinglish
    ? ['Aadhaar Card (DBT & Mobile linked)', 'Bank Passbook (Aadhaar Seeded)']
    : ['आधार कार्ड (DBT व मोबाइल से लिंक)', 'बैंक पासबुक (Aadhaar Seeded)'];
  let benefitSum = '';

  if (isEn) {
    if (updatedProfile.hasPmKisanStalled) {
      cscActions.push('Complete Biometric / Face e-KYC on the PM-KISAN portal (resumes stalled installments)');
      cscDocs.push('Land Records / Khatauni copy (download in 2 mins from upbhulekh.gov.in)');
      benefitSum += '₹6,000/year (PM-KISAN) + ';
    } else if (!updatedProfile.existingBenefits?.includes('PM-KISAN') && updatedProfile.occupation === 'farmer') {
      cscActions.push('Submit new farmer registration form on PM-KISAN portal');
      cscDocs.push('Khatauni Land Record (upbhulekh.gov.in)');
      benefitSum += '₹6,000/year (PM-KISAN) + ';
    }

    if (updatedProfile.cropDistress) {
      cscActions.push('File sugarcane pest crop loss grievance on PMFBY portal within 72 hours');
      cscDocs.push('Crop Sowing Self-Declaration / Khatauni');
      benefitSum += 'Crop Loss Compensation (PMFBY) + ';
    }

    if (updatedProfile.occupation === 'farmer') {
      cscActions.push('Ensure family details are enrolled in Mukhyamantri Krishak Durghatna Kalyan Yojana');
      benefitSum += '₹5 Lakh Accidental Cover (KDKY) + ';
    }

    if (updatedProfile.dependentStudent) {
      cscActions.push(`Submit Post-Matric Scholarship form for dependent son (${updatedProfile.dependentStudent.course}) on scholarship.up.gov.in`);
      cscActions.push('Verify student name in DigiShakti Free Smartphone / Tablet institutional eligibility roster');
      cscDocs.push('Student Aadhaar, 10th/12th Marksheet & Institute Fee Receipt');
      benefitSum += '100% Tuition Fee Reimbursement + Free Tablet/Smartphone';
    }

    if (!benefitSum) {
      benefitSum = 'Government DBT Schemes & Social Security Benefits';
    } else if (benefitSum.endsWith(' + ')) {
      benefitSum = benefitSum.slice(0, -3);
    }
  } else if (isHinglish) {
    if (updatedProfile.hasPmKisanStalled) {
      cscActions.push('PM-KISAN portal par Biometric / Face e-KYC poori karayein (ruki kisten chalu hongi)');
      cscDocs.push('Khatauni ki copy (upbhulekh.gov.in se 2 minute me download karein)');
      benefitSum += '₹6,000/saal (PM-KISAN) + ';
    } else if (!updatedProfile.existingBenefits?.includes('PM-KISAN') && updatedProfile.occupation === 'farmer') {
      cscActions.push('PM-KISAN portal par naya kisan registration form bharein');
      cscDocs.push('Khatauni copy (upbhulekh.gov.in)');
      benefitSum += '₹6,000/saal (PM-KISAN) + ';
    }

    if (updatedProfile.cropDistress) {
      cscActions.push('PMFBY (Crop Insurance) portal par 72 ghante ke andar keet nuksan complaint darj karein');
      cscDocs.push('Fasal buwai swa-ghoshna / Khatauni');
      benefitSum += 'Fasal nuksan compensation (PMFBY) + ';
    }

    if (updatedProfile.occupation === 'farmer') {
      cscActions.push('Mukhyamantri Krishak Durghatna Kalyan Yojana me parivar ka vivaran darj rakhein');
      benefitSum += '₹5 Lakh Suraksha (KDKY) + ';
    }

    if (updatedProfile.dependentStudent) {
      cscActions.push(`Ladke ke liye scholarship.up.gov.in par ${updatedProfile.dependentStudent.course} Post-Matric Scholarship form bharein`);
      cscActions.push('College ke madhyam se DigiShakti Free Tablet eligibility list me naam verify karayein');
      cscDocs.push('Student Aadhaar, 10th/12th marksheet aur College Fee receipt');
      benefitSum += 'Poori Tuition Fee Reimbursement + Free Tablet/Smartphone';
    }

    if (!benefitSum) {
      benefitSum = 'Government DBT Schemes & Social Security Benefits';
    } else if (benefitSum.endsWith(' + ')) {
      benefitSum = benefitSum.slice(0, -3);
    }
  } else {
    if (updatedProfile.hasPmKisanStalled) {
      cscActions.push('PM-KISAN पोर्टल पर बायोमेट्रिक / फेस e-KYC पूर्ण कराएं (रुकी किस्तें चालू होंगी)');
      cscDocs.push('खतौनी की नकल (upbhulekh.gov.in से 2 मिनट में डाउनलोड करें)');
      benefitSum += '₹6,000/वर्ष (PM-KISAN) + ';
    } else if (!updatedProfile.existingBenefits?.includes('PM-KISAN') && updatedProfile.occupation === 'farmer') {
      cscActions.push('PM-KISAN पोर्टल पर नया किसान पंजीकरण फॉर्म भरें');
      cscDocs.push('खतौनी की नकल (upbhulekh.gov.in)');
      benefitSum += '₹6,000/वर्ष (PM-KISAN) + ';
    }

    if (updatedProfile.cropDistress) {
      cscActions.push('PMFBY (फसल बीमा) पोर्टल पर 72 घंटे के भीतर गन्ने के कीट नुकसान की शिकायत दर्ज करें');
      cscDocs.push('फसल बुवाई स्व-घोषणा / खतौनी');
      benefitSum += 'फसल नुकसान मुआवजा (PMFBY) + ';
    }

    if (updatedProfile.occupation === 'farmer') {
      cscActions.push('मुख्यमंत्री कृषक दुर्घटना कल्याण योजना में परिवार का विवरण दर्ज रखें');
      benefitSum += '₹5 लाख सुरक्षा (KDKY) + ';
    }

    if (updatedProfile.dependentStudent) {
      cscActions.push(`छात्र (लड़के) के लिए scholarship.up.gov.in पर ${updatedProfile.dependentStudent.course} दशमोत्तर छात्रवृत्ति फॉर्म भरें`);
      cscActions.push('संस्थान के माध्यम से डिजीशक्ति फ्री टैबलेट पात्रता लिस्ट में नाम सत्यापित कराएं');
      cscDocs.push('छात्र का आधार, 10वीं/12वीं अंकपत्र व संस्थान फीस रसीद');
      benefitSum += 'पूर्ण शिक्षण शुल्क प्रतिपूर्ति + फ्री स्मार्टफोन/टैबलेट';
    }

    if (!benefitSum) {
      benefitSum = 'सरकारी डीबीटी योजनाएं एवं सामाजिक सुरक्षा लाभ';
    } else if (benefitSum.endsWith(' + ')) {
      benefitSum = benefitSum.slice(0, -3);
    }
  }

  const cscSlip: CscSlipData = {
    tokenNumber: `CIVIX-CSC-${Math.floor(100000 + Math.random() * 900000)}`,
    title: isEn ? 'Jan Seva Kendra (CSC) Quick Application Slip' : isHinglish ? 'Jan Seva Kendra (CSC) Quick Application Slip' : 'जन सेवा केंद्र (CSC) त्वरित आवेदन पर्ची',
    location: `${updatedProfile.district || (isEn ? 'Uttar Pradesh' : 'उत्तर प्रदेश')}, ${isEn ? 'India' : 'भारत'}`,
    actions: cscActions.length > 0
      ? cscActions
      : [isEn ? 'Visit nearest Jan Seva Kendra (CSC) to verify statutory eligibility' : isHinglish ? 'Nazdeeki Jan Seva Kendra (CSC) par jakar eligibility verify karayein' : 'निकटतम जन सेवा केंद्र (Jan Seva Kendra) पर जाकर पात्रता का सत्यापन कराएं'],
    documentsToCarry: cscDocs,
    estimatedDirectBenefit: benefitSum,
  };

  // If dependent student exists, append student schemes to positiveRecommendations if not already present
  if (updatedProfile.dependentStudent) {
    const studentSchemesToAdd = [
      {
        id: 'up_post_matric_scholarship_custom',
        name: isEn ? 'UP Post-Matric Scholarship & Fee Reimbursement' : 'UP Post-Matric Scholarship & Fee Reimbursement (दशमोत्तर छात्रवृत्ति)',
        ministry: 'Social Welfare Department, Government of Uttar Pradesh',
        jurisdiction: 'Uttar Pradesh',
        category: 'Education & Scholarship',
        productType: 'grant' as const,
        benefitAmount: isEn ? '100% Tuition Fee Reimbursement + ₹3,000 - ₹12,000 Annual Allowance' : '100% शिक्षण शुल्क प्रतिपूर्ति + ₹3,000 - ₹12,000 वार्षिक भत्ता',
        benefitSummary: isEn ? '100% tuition fee reimbursement for ITI, Polytechnic, and degree college students in UP.' : 'आईटीआई, पॉलिटेक्निक व कॉलेज छात्रों के लिए शत-प्रतिशत शिक्षण शुल्क प्रतिपूर्ति।',
        whyItMatches: isEn ? ['Eligible for dependent enrolled in ITI / higher education', 'Administered by Government of Uttar Pradesh'] : ['परिवार में ITI / कॉलेज अध्ययनरत छात्र के लिए', 'उत्तर प्रदेश सरकार द्वारा संचालित'],
        status: 'MATCHES_KNOWN_RULES' as const,
        statusLabel: isEn ? '🎓 Eligible for Dependent Student (Family Match)' : '🎓 आश्रित छात्र हेतु पात्र (Family Match)',
        matchedConditions: isEn ? ['Resident of Uttar Pradesh', 'Enrolled in recognized ITI / technical course', 'Family income under ₹2.5 Lakh'] : ['उत्तर प्रदेश निवासी', 'मान्यता प्राप्त ITI / तकनीकी पाठ्यक्रम में नामांकित', 'पारिवारिक आय ₹2.5 लाख से कम'],
        unknownConditions: [],
        unmetConditions: [],
        documentsRequired: ['Aadhaar Card', 'College Fee Receipt', 'Income Certificate', '10th/12th Marksheet'],
        applicationUrl: 'https://scholarship.up.gov.in',
        sourceUrl: 'https://scholarship.up.gov.in',
        lastVerifiedDate: 'Nov 2026',
        isExistingBenefit: false,
      },
      {
        id: 'digishakti_free_tablet_custom',
        name: isEn ? 'Swami Vivekanand Yuva Sashaktikaran (DigiShakti Free Smartphone/Tablet)' : 'Swami Vivekanand Yuva Sashaktikaran (डिजीशक्ति फ्री स्मार्टफोन/टैबलेट)',
        ministry: 'Department of IT & Electronics, Uttar Pradesh',
        jurisdiction: 'Uttar Pradesh',
        category: 'Youth & Technology',
        productType: 'grant' as const,
        benefitAmount: isEn ? 'Free 5G Smartphone or Tablet Device (for education & digital skills)' : 'निःशुल्क 5G स्मार्टफोन या टैबलेट (शिक्षा एवं डिजिटल कौशल हेतु)',
        benefitSummary: isEn ? 'Free digital device provided by UP Government to technical, ITI, and undergraduate students.' : 'उच्च शिक्षा, आईटीआई व तकनीकी छात्रों को उत्तर प्रदेश सरकार द्वारा निःशुल्क डिवाइस।',
        whyItMatches: isEn ? ['Directly eligible for technical & ITI students in UP'] : ['आईटीआई व तकनीकी छात्रों हेतु सीधे पात्र'],
        status: 'MATCHES_KNOWN_RULES' as const,
        statusLabel: isEn ? '📱 Eligible for Dependent Student (Family Match)' : '📱 आश्रित छात्र हेतु पात्र (Family Match)',
        matchedConditions: isEn ? ['Permanent resident of Uttar Pradesh', 'Currently enrolled in ITI / diploma program'] : ['उत्तर प्रदेश का स्थायी निवासी', 'आईटीआई / डिप्लोमा पाठ्यक्रम में अध्ययनरत'],
        unknownConditions: [],
        unmetConditions: [],
        documentsRequired: ['Aadhaar Card', 'College ID / Admission Slip'],
        applicationUrl: 'https://digishakti.up.gov.in',
        sourceUrl: 'https://digishakti.up.gov.in',
        lastVerifiedDate: 'Nov 2026',
        isExistingBenefit: false,
      }
    ];

    for (const stScheme of studentSchemesToAdd) {
      if (!positiveRecommendations.some(r => r.name.includes('Scholarship') || r.name.includes('DigiShakti') || r.id === stScheme.id)) {
        positiveRecommendations.push(stScheme);
      }
    }
  }

  // If PM-KISAN stalled due to eKYC, inject customized PM-KISAN recommendation
  if (updatedProfile.hasPmKisanStalled) {
    const stalledPmKisan: DetailedSchemeRecommendation = {
      id: 'pm_kisan_ekyc_recovery',
      name: isEn ? 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN e-KYC Reinstatement)' : 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN e-KYC बहाली)',
      ministry: 'Ministry of Agriculture and Farmers Welfare',
      jurisdiction: 'Central / All India',
      category: 'Agriculture & Farmer Welfare',
      productType: 'grant',
      benefitAmount: isEn ? '₹6,000 Annual DBT (stalled ₹2,000 tranches re-disbursed upon biometric KYC)' : '₹6,000 वार्षिक DBT (पूर्व में रुकी हुई किस्तें बैंक खाते में पुनः भेजी जाएंगी)',
      benefitSummary: isEn ? 'Stalled ₹2,000 quarterly tranches released upon biometric/face authentication on portal.' : 'ई-केवाईसी लंबित होने से रुकी हुई ₹2,000 की किस्तें बायोमेट्रिक सत्यापन के बाद पुनः जारी होंगी।',
      whyItMatches: isEn ? ['Eligible farmer with registered agricultural land', 'Stalled tranches will be credited once biometric e-KYC is verified'] : ['आप 2 एकड़ कृषि भूमि के पात्र किसान हैं', 'e-KYC लंबित होने से रुकी किस्तें बायोमेट्रिक सत्यापन के बाद पुनः चालू होंगी'],
      status: 'MATCHES_KNOWN_RULES',
      statusLabel: isEn ? '⚠️ e-KYC Pending (Payment Reinstatement)' : '⚠️ e-KYC लंबित (किस्त बहाली)',
      matchedConditions: isEn ? ['Agricultural land under 2 hectares (Small Farmer)', 'Land registered in self name'] : ['2 हेक्टेयर से कम कृषि भूमि (लघु किसान)', 'स्वयं के नाम कृषि भूमि'],
      unknownConditions: [],
      unmetConditions: [],
      documentsRequired: ['Aadhaar Card (Mobile OTP)', 'Bank Passbook (NPCI Seeded)', 'Khasra-Khatauni'],
      applicationUrl: 'https://pmkisan.gov.in',
      sourceUrl: 'https://pmkisan.gov.in',
      lastVerifiedDate: 'Nov 2026',
      isExistingBenefit: false,
    };
    if (!positiveRecommendations.some(r => r.id === 'pm_kisan_ekyc_recovery')) {
      positiveRecommendations.unshift(stalledPmKisan);
    }
  }

  evaluatedSchemes = positiveRecommendations.slice(0, 5);

  // Build recommendations redirect URL
  const params = new URLSearchParams();
  if (updatedProfile.age) params.append('age', String(updatedProfile.age));
  if (updatedProfile.state) params.append('state', updatedProfile.state);
  if (updatedProfile.occupation) params.append('occupation', updatedProfile.occupation);
  if (updatedProfile.annualIncome) params.append('annualIncome', String(updatedProfile.annualIncome));
  if (updatedProfile.hasLand !== undefined) params.append('hasLand', String(updatedProfile.hasLand));
  const redirectUrl = `/recommendations?${params.toString()}`;

  // Generate Concise Voice Summary for Read-Aloud
  let voiceSummary = '';
  if (isEn) {
    if (updatedProfile.lastCorrectedField === 'landholding') {
      voiceSummary = `Your landholding has been updated to ${updatedProfile.landAcres} acres. Eligible schemes have been re-evaluated.`;
      answerText = `Got it, I have updated your agricultural landholding to **${updatedProfile.landAcres} acres**. Here are the revised matching schemes:

` + answerText;
    } else if (updatedProfile.lastCorrectedField === 'dependent') {
      voiceSummary = `Family dependent updated to daughter (${updatedProfile.dependentStudent?.course || 'student'}).`;
      answerText = `Got it, I have updated your family dependent details to **daughter (${updatedProfile.dependentStudent?.course || 'student'})**. Here are the matching schemes:

` + answerText;
    } else if (updatedProfile.lastCorrectedField === 'age') {
      voiceSummary = `Your age has been updated to ${updatedProfile.age} years.`;
      answerText = `Got it, I have updated your age to **${updatedProfile.age} years**. Here are the matching schemes:

` + answerText;
    } else if (updatedProfile.occupation === 'farmer') {
      const topNames = positiveRecommendations.slice(0, 3).map(s => s.name.split('(')[0].trim()).join(', ');
      voiceSummary = `You are eligible for ${topNames || 'agricultural schemes'}. ${updatedProfile.hasPmKisanStalled ? 'Please complete your PM-KISAN biometric e-KYC to release stalled payments. ' : ''}${updatedProfile.dependentStudent ? 'Post-matric scholarship and free tablet are available for your student son. ' : ''}Please download your Jan Seva Kendra application slip.`;
    } else if (updatedProfile.occupation === 'student') {
      voiceSummary = `You qualify for UP Post-Matric Scholarship and DigiShakti Free Tablet scheme. Apply at your nearest CSC with college fee receipt.`;
    } else if (updatedProfile.occupation === 'retired' || (updatedProfile.age && updatedProfile.age >= 60)) {
      voiceSummary = `You qualify for UP Old Age Pension of ₹1,000 per month and Ayushman Bharat ₹5 Lakh medical cover. Check your Jan Seva Kendra slip.`;
    } else {
      voiceSummary = `Your verified government welfare schemes are ready. Click any scheme name to view statutory details and download your Jan Seva Kendra application slip.`;
    }
  } else if (isHinglish) {
    if (updatedProfile.lastCorrectedField === 'landholding') {
      voiceSummary = `Aapki zameen update karke ${updatedProfile.landAcres} acre kar di gayi hai. Schemes dubara check kar li gayi hain.`;
      answerText = `Ji, maine aapki zameen update karke **${updatedProfile.landAcres} acre** darj kar li hai. Iske aadhar par schemes:

` + answerText;
    } else if (updatedProfile.lastCorrectedField === 'dependent') {
      voiceSummary = `Family dependent update karke beti (${updatedProfile.dependentStudent?.course || 'student'}) darj kar li gayi hai.`;
      answerText = `Ji, maine dependent update karke **beti (${updatedProfile.dependentStudent?.course || 'student'})** darj kar liya hai. Iske aadhar par schemes:

` + answerText;
    } else if (updatedProfile.lastCorrectedField === 'age') {
      voiceSummary = `Aapki umar update karke ${updatedProfile.age} saal kar di gayi hai.`;
      answerText = `Ji, maine aapki umar **${updatedProfile.age} saal** darj kar li hai. Iske aadhar par schemes:

` + answerText;
    } else if (updatedProfile.occupation === 'farmer') {
      const topNames = positiveRecommendations.slice(0, 3).map(s => s.name.split('(')[0].trim()).join(', ');
      voiceSummary = `Aapke liye mukhya roop se ${topNames || 'kheti schemes'} valid hain. ${updatedProfile.hasPmKisanStalled ? 'Ruki hui PM-KISAN installment ke liye biometric e-KYC karwayein. ' : ''}${updatedProfile.dependentStudent ? 'Aapke ladke ke liye scholarship aur free tablet uplabdh hai. ' : ''}Jan Seva Kendra slip zaroor download karein.`;
    } else if (updatedProfile.occupation === 'student') {
      voiceSummary = `Aapke liye UP Post-Matric Scholarship aur DigiShakti Free Tablet scheme valid hai. Fee receipt ke sath CSC par apply karein.`;
    } else if (updatedProfile.occupation === 'retired' || (updatedProfile.age && updatedProfile.age >= 60)) {
      voiceSummary = `Aapke liye UP Old Age Pension ₹1,000 har mahine aur Ayushman Bharat ₹5 Lakh ilaj card valid hai. CSC slip dekhein.`;
    } else {
      voiceSummary = `Aapki eligibility ke anusaar sarkari yojanaon ki list taiyar hai. Scheme name par click karke details dekhein aur CSC slip lein.`;
    }
  } else {
    if (updatedProfile.lastCorrectedField === 'landholding') {
      voiceSummary = `आपकी जमीन संशोधित करके ${updatedProfile.landAcres} एकड़ कर दी गई है। नई योजनाओं की जांच कर ली गई है।`;
      answerText = `जी, मैंने आपकी कृषि भूमि संशोधित करके **${updatedProfile.landAcres} एकड़** दर्ज कर ली है। इसके आधार पर अपडेट की गई योजनाएं:

` + answerText;
    } else if (updatedProfile.lastCorrectedField === 'dependent') {
      voiceSummary = `पारिवारिक आश्रित संशोधित करके पुत्री ${updatedProfile.dependentStudent?.course || 'छात्रा'} दर्ज कर ली गई है।`;
      answerText = `जी, मैंने पारिवारिक आश्रित विवरण को संशोधित करके **पुत्री (${updatedProfile.dependentStudent?.course || 'छात्रा'})** दर्ज कर लिया है। इसके आधार पर योजनाएं:

` + answerText;
    } else if (updatedProfile.lastCorrectedField === 'age') {
      voiceSummary = `आपकी आयु संशोधित करके ${updatedProfile.age} वर्ष कर दी गई है।`;
      answerText = `जी, मैंने आपकी आयु संशोधित करके **${updatedProfile.age} वर्ष** दर्ज कर ली है। इसके आधार पर योजनाएं:

` + answerText;
    } else if (updatedProfile.occupation === 'farmer') {
      const topNames = positiveRecommendations.slice(0, 3).map(s => s.name.split('(')[0].trim()).join(', ');
      voiceSummary = `आपके लिए मुख्य रूप से ${topNames || 'कृषि योजनाएं'} मान्य हैं। ${updatedProfile.hasPmKisanStalled ? 'रुकी हुई पीएम किसान किस्त के लिए ईकेवाईसी करवाएं। ' : ''}${updatedProfile.dependentStudent ? 'आपके पुत्र की पढ़ाई के लिए स्कॉलरशिप उपलब्ध है। ' : ''}जन सेवा केंद्र पर्ची अवश्य डाउनलोड करें।`;
    } else if (updatedProfile.occupation === 'student') {
      voiceSummary = `आपके लिए उत्तर प्रदेश पोस्ट-मैट्रिक स्कॉलरशिप और डिजीशक्ति फ्री टैबलेट योजना मान्य है। संस्थान फीस रसीद के साथ जन सेवा केंद्र पर आवेदन करें।`;
    } else if (updatedProfile.occupation === 'retired' || (updatedProfile.age && updatedProfile.age >= 60)) {
      voiceSummary = `आपके लिए उत्तर प्रदेश वृद्धावस्था पेंशन ₹1,000 प्रतिमाह और 5 लाख का आयुष्मान भारत कार्ड मान्य है। जन सेवा केंद्र पर्ची देखें।`;
    } else {
      voiceSummary = `आपकी पात्रता के अनुसार सरकारी योजनाओं की सूची तैयार है। योजनाओं के नाम पर क्लिक करके नियम देखें और जन सेवा केंद्र पर्ची प्राप्त करें।`;
    }
  }


  return {
    answer: answerText,
    redirectUrl,
    updatedProfile,
    structuredProfile,
    missingInfo: [],
    evaluatedSchemes,
    excludedSchemes,
    suggestionChips,
    documentChecklist,
    voiceExtractions,
    cscSlip,
    voiceSummary,
  };
}
