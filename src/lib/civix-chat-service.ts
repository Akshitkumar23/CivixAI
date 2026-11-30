import { evaluateSchemeStatutory, normalizeState, SchemeEvaluationResult } from '@/lib/eligibility-engine';
import schemesData from '@/lib/schemes.json';

export interface CivixChatInput {
  query: string;
  context?: any;
  currentProfile?: Record<string, any>;
  conversationHistory?: Array<{ role: 'user' | 'bot'; text: string }>;
}

export interface CivixChatOutput {
  answer: string;
  redirectUrl?: string;
  updatedProfile: Record<string, any>;
  missingInfo: string[];
  evaluatedSchemes: SchemeEvaluationResult[];
  suggestionChips: string[];
  documentChecklist: Array<{ name: string; icon: string; detail?: string }>;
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
 * STAGE 0: Greeting (e.g. "Hii", "Hello", "Namaste")
 * STAGE 1: Broad Category Request without qualifiers (e.g. "Kheti ki madad", "Scholarship chahiye")
 * STAGE 2: Fact-rich query (e.g. "Bijnor UP farmer with 2 acres land")
 * STAGE 3: Low-literacy / Assistance inquiry (e.g. "Mujhe padhna nahi aata")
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

  // 2. Low-literacy assistance check (UPCST Synopsis Example 6)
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

  // 3. Check for Concrete Profile Facts (Land size, Income, Age, Specific Location, Ownership)
  const hasLandFact = /(\d+(?:\.\d+)?)\s*(?:acre|acres|ekad|एकड़|hectare|hektar|हेक्टेयर|bigha|बीघा)/i.test(q) || profile.landSize !== undefined;
  const hasIncomeFact = /(\d+)\s*(?:lakh|thousand|hazaar|k|लाख|हज़ार)/i.test(q) || profile.annualIncome !== undefined;
  const hasAgeFact = /(\d{2})\s*(?:years|yr|yrs|saal|sal|varsh|साल|वर्ष)/i.test(q) || (profile.age !== undefined && profile.age !== 35);
  const hasSpecificContext = q.includes('pm-kisan') || q.includes('pm kisan') || q.includes('bijnor') || q.includes('lucknow') || q.includes('ganna');

  const hasFacts = hasLandFact || hasIncomeFact || hasAgeFact || hasSpecificContext;

  if (hasFacts) {
    return { stage: 'FACT_EVALUATION', isGreeting: false, hasFacts: true };
  }

  // 4. Broad Category query without facts (Needs clarification before evaluating)
  return { stage: 'CATEGORY_DISCOVERY', isGreeting: false, hasFacts: false };
}

/**
 * Natural Conversational Entity Extraction & Profile State Management
 * Follows UPCST Synopsis Module 3 & 4 (Common Query Processing & User Profile)
 */
export function extractAndMergeProfile(
  rawQuery: string,
  currentProfile: Record<string, any> = {}
): { profile: Record<string, any>; categoryIntent: string; lang: 'en' | 'hi' } {
  const lower = rawQuery.toLowerCase();
  const lang = detectLanguage(rawQuery);

  const profile: Record<string, any> = { ...currentProfile };

  // 1. State & District extraction
  if (
    lower.includes('up') ||
    lower.includes('u.p.') ||
    lower.includes('uttar pradesh') ||
    lower.includes('उत्तर प्रदेश') ||
    lower.includes('यूपी')
  ) {
    profile.state = 'Uttar Pradesh';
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
      profile.district = dist.charAt(0).toUpperCase() + dist.slice(1);
      profile.state = 'Uttar Pradesh';
      break;
    }
  }

  // 2. Landholding extraction
  const acreMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:acre|acres|ekad|एकड़|एकड)/);
  const hectareMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:hectare|hectares|hektar|ha|हेक्टेयर|हेक्टयर)/);
  const bighaMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:bigha|beegha|बीघा|बीगा)/);

  if (acreMatch) {
    const acres = parseFloat(acreMatch[1]);
    profile.landSize = parseFloat((acres * 0.404686).toFixed(2));
    profile.landAcres = acres;
    profile.hasLand = true;
  } else if (hectareMatch) {
    const ha = parseFloat(hectareMatch[1]);
    profile.landSize = ha;
    profile.landAcres = parseFloat((ha * 2.47105).toFixed(1));
    profile.hasLand = true;
  } else if (bighaMatch) {
    const bigha = parseFloat(bighaMatch[1]);
    profile.landSize = parseFloat((bigha * 0.25).toFixed(2));
    profile.hasLand = true;
  }

  // 3. Occupation & Core Category Intent
  const hasWord = (w: string) => new RegExp(`(^|\\s|[.,!?;])${w}($|\\s|[.,!?;])`, 'i').test(rawQuery);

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
    lower.includes('bhoomi') ||
    lower.includes('bhumi') ||
    lower.includes('भूमि') ||
    hasWord('ganna') ||
    hasWord('गन्ना') ||
    hasWord('sugarcane') ||
    hasWord('gehu') ||
    hasWord('गेहूं') ||
    hasWord('wheat') ||
    hasWord('dhan') ||
    hasWord('धान') ||
    hasWord('paddy') ||
    lower.includes('खाद') ||
    lower.includes('बीज') ||
    lower.includes('सिंचाई') ||
    profile.hasLand === true ||
    (profile.landSize !== undefined && profile.landSize > 0);

  if (isAgriContext && !lower.includes('student') && !lower.includes('scholarship') && !lower.includes('vendor')) {
    profile.occupation = 'farmer';
    profile.categoryIntent = 'agriculture';
    if (profile.hasLand === undefined) profile.hasLand = true;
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
  }

  // 4. Age extraction
  const ageMatch = lower.match(/(?:age|umar|उम्र|आयु)\s*(?:is|hai|:)?\s*(\d{2})/) ||
                   lower.match(/(\d{2})\s*(?:years|year|yr|yrs|saal|sal|varsh|साल|वर्ष)/);
  if (ageMatch) {
    profile.age = parseInt(ageMatch[1], 10);
  }

  // 5. Income extraction
  const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|लाख)/);
  const thousandMatch = lower.match(/(\d+)\s*(?:thousand|hazaar|k|हज़ार|हजार)/);
  if (lakhMatch) {
    profile.annualIncome = parseFloat(lakhMatch[1]) * 100000;
  } else if (thousandMatch) {
    profile.annualIncome = parseFloat(thousandMatch[1]) * 1000;
  }

  // 6. Caste Category / Social group
  if (lower.includes('sc') || lower.includes('scheduled caste') || lower.includes('dalit') || lower.includes('अनुसूचित जाति')) {
    profile.casteCategory = 'SC';
  } else if (lower.includes('st') || lower.includes('tribal') || lower.includes('अनुसूचित जनजाति')) {
    profile.casteCategory = 'ST';
  } else if (lower.includes('obc') || lower.includes('पिछड़ा') || lower.includes('pichhda')) {
    profile.casteCategory = 'OBC';
  } else if (lower.includes('general') || lower.includes('सामान्य')) {
    profile.casteCategory = 'General';
  }

  // 7. BPL / Ration card
  if (lower.includes('bpl') || lower.includes('ration card') || lower.includes('राशन कार्ड') || lower.includes('antodaya') || lower.includes('गरीब')) {
    profile.isBPL = true;
  }

  return { profile, categoryIntent: profile.categoryIntent || 'general', lang };
}

/**
 * Main Civic Chat Engine
 */
export async function handleCivixChatQuery(input: CivixChatInput): Promise<CivixChatOutput> {
  const rawQuery = (input.query || '').trim();
  const currentProfile = input.currentProfile || {};
  const { profile: updatedProfile, categoryIntent, lang } = extractAndMergeProfile(rawQuery, currentProfile);
  const stageInfo = detectConversationalStage(rawQuery, updatedProfile);

  // ── STAGE 0: PURE GREETING (UPCST Synopsis Stage 1) ──
  if (stageInfo.isGreeting) {
    const isEn = lang === 'en';
    const answerText = isEn
      ? `Hello! Welcome to **CivixAI Civic Assistant**.\n\n` +
        `I help citizens in Uttar Pradesh and across India discover statutory benefits, subsidies, scholarships, and pensions with zero bureaucratic confusion.\n\n` +
        `To get started, please tell me your occupation, situation, or what support you are looking for, or choose an option below:`
      : `नमस्ते! **CivixAI जन-कल्याण सहायक** में आपका स्वागत है।\n\n` +
        `हम उत्तर प्रदेश व भारत सरकार की 157+ प्रमाणित योजनाओं में से आपकी सही पात्रता (eligibility) और जरूरी कागजात खोजने में मदद करते हैं।\n\n` +
        `शुरू करने के लिए, अपनी आवश्यकता बताएं (जैसे: खेती की मदद, छात्रवृत्ति, दुकान लोन या पेंशन) या नीचे दिए गए विकल्पों पर टैप करें:`;

    const suggestionChips = isEn
      ? [
          '🌾 Small Farmer Subsidies & PM-KISAN',
          '🎓 Student Scholarship & Free Tablet',
          '👵 Senior Citizen Pension & Ayushman',
          '🏪 PM SVANidhi & Small Business Loan'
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
      missingInfo: [],
      evaluatedSchemes: [],
      suggestionChips,
      documentChecklist: [],
    };
  }

  // ── STAGE 3: LOW-LITERACY ASSISTANCE (UPCST Synopsis Example 6) ──
  if (stageInfo.stage === 'ASSISTED_GUIDANCE') {
    const isEn = lang === 'en';
    const answerText = isEn
      ? `Don't worry! You do not need to read long forms or fill complicated documents yourself.\n\n` +
        `**Here is how you can easily apply with assistance:**\n\n` +
        `1. 🎧 **Voice Read-Aloud**: Tap the **"Listen" (बोलकर सुनाएं)** button below any response to hear the schemes and documents read out loud.\n` +
        `2. 🏢 **Assisted Application at CSC / Jan Seva Kendra**:\n` +
        `   • Visit your nearest **Gram Panchayat Jan Seva Kendra (CSC)** with your Aadhaar card and Bank Passbook.\n` +
        `   • The Village Level Entrepreneur (VLE) will register your application directly on the official portal without any paperwork.\n` +
        `3. 📞 **UP Government Kisan & Citizen Helpline**: Call toll-free **1800-180-1551** for direct audio support.\n\n` +
        `What assistance are you looking for today? Tell me by clicking the microphone button.`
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
      missingInfo: [],
      evaluatedSchemes: [],
      suggestionChips: isEn
        ? ['🌾 Subsidies for farmers', '👵 Old age pension assistance', 'Find nearest Jan Seva Kendra']
        : ['🌾 किसान योजनाओं की जानकारी', '👵 वृद्धावस्था पेंशन के नियम', 'नजदीकी जन सेवा केंद्र कहां है?'],
      documentChecklist: [
        { name: 'Aadhaar Card', icon: '🪪', detail: 'Original ID proof' },
        { name: 'Bank Passbook', icon: '🏦', detail: 'For direct DBT transfer' },
        { name: 'Mobile Phone', icon: '📱', detail: 'For OTP verification at CSC' },
      ],
    };
  }

  // ── STAGE 1: BROAD CATEGORY DISCOVERY (UPCST Synopsis Stage 2) ──
  if (stageInfo.stage === 'CATEGORY_DISCOVERY') {
    const isEn = lang === 'en';
    let followUpQuestion = '';
    let suggestionChips: string[] = [];

    if (categoryIntent === 'agriculture' || updatedProfile.occupation === 'farmer') {
      followUpQuestion = isEn
        ? `To check exact statutory eligibility for agriculture schemes (like PM-KISAN ₹6,000, PMFBY crop insurance, and Krishi Yantra 50% subsidy):\n\n` +
          `**Could you tell me how many acres of agricultural land you cultivate, and your district in Uttar Pradesh?**`
        : `उत्तर प्रदेश में किसानों के लिए कई योजनाएं (जैसे PM-किसान ₹6,000, फसल बीमा और कृषि यंत्र पर 50% तक सब्सिडी) उपलब्ध हैं।\n\n` +
          `सटीक पात्रता जांचने के लिए, **कृपया बताएं कि आपके पास कितनी जमीन (जैसे 1 एकड़, 2 एकड़ या 5 बीघा) है और आपका जिला कौन सा है?**`;

      suggestionChips = isEn
        ? ['I have 1 acre land in UP', 'I have 2 acres land in UP', 'I have 5 acres or more', 'I do tenant / sharecropping farming']
        : ['मेरे पास 1 एकड़ जमीन है', 'मेरे पास 2 एकड़ जमीन है', 'मेरे पास 5 बीघा जमीन है', 'मैं बटाईदार/किराए पर खेती करता हूं'];
    } else if (categoryIntent === 'scholarship' || updatedProfile.occupation === 'student') {
      followUpQuestion = isEn
        ? `For student scholarships and free smartphone/tablet schemes in UP (DigiShakti & Post-Matric):\n\n` +
          `**What course/class are you pursuing (e.g. 10th/12th, B.Tech, Graduation), and is your annual family income below ₹2.5 Lakh?**`
        : `छात्रवृत्ति (UP Scholarship) और फ्री स्मार्टफोन/टैबलेट योजना (डिजीशक्ति) के लिए:\n\n` +
          `**आप किस कक्षा या कोर्स में पढ़ रहे हैं (जैसे 12वीं, ग्रेजुएशन, आईटीआई या बीटेक), और क्या आपकी पारिवारिक आय ₹2.5 लाख से कम है?**`;

      suggestionChips = isEn
        ? ['College/Graduation student, income < ₹2L', '11th/12th standard student', 'Technical/Diploma/B.Tech student', 'SC/ST category student']
        : ['ग्रेजुएशन छात्र, आय ₹2 लाख से कम', '11वीं / 12वीं कक्षा का छात्र', 'बीटेक / डिप्लोमा छात्र', 'SC/ST वर्ग का छात्र'];
    } else if (categoryIntent === 'pension') {
      followUpQuestion = isEn
        ? `For social welfare pensions in Uttar Pradesh (Old Age Pension ₹1,000/month, Widow Pension, Divyang Pension):\n\n` +
          `**Please tell me your age, and whether your family possesses a BPL / Antyodaya ration card.**`
        : `उत्तर प्रदेश वृद्धावस्था पेंशन (₹1,000 प्रतिमाह) व सामाजिक सुरक्षा के लिए:\n\n` +
          `**कृपया अपनी सटीक आयु (जैसे 60 वर्ष या 65 वर्ष) और क्या आपके पास बीपीएल (BPL) राशन कार्ड है, यह बताएं।**`;

      suggestionChips = isEn
        ? ['Age 60+, rural resident', 'Age 65+, BPL ration card holder', 'Looking for Widow / Destitute Pension', 'Looking for Divyang / Disability Pension']
        : ['उम्र 60 वर्ष, ग्रामीण क्षेत्र', 'उम्र 65 वर्ष, BPL राशन कार्ड है', 'निराश्रित महिला / विधवा पेंशन', 'दिव्यांग पेंशन की जानकारी'];
    } else if (categoryIntent === 'vendor') {
      followUpQuestion = isEn
        ? `For street vendors and small retail shops in Uttar Pradesh:\n\n` +
          `PM SVANidhi offers collateral-free loans starting at ₹10,000 up to ₹50,000 with 7% interest subsidy, and Mudra offers up to ₹10 Lakh.\n\n` +
          `**Do you operate a street vending stall or a shop, and what loan amount do you require?**`
        : `छोटे दुकानदारों व रेहड़ी-पटरी विक्रेताओं के लिए:\n\n` +
          `पीएम स्वनिधि (PM SVANidhi) में ₹10,000 से ₹50,000 तक बिना गारंटी ब्याज सब्सिडी वाला लोन और मुद्रा योजना में ₹10 लाख तक मिलता है।\n\n` +
          `**आपकी दुकान/ठेला किस प्रकार का है, और आपको कितने कार्यशील पूंजी (working capital) की जरूरत है?**`;

      suggestionChips = isEn
        ? ['Street vendor needing ₹10,000 initial loan', 'Small shop needing ₹50,000 working capital', 'Artisan wanting PM Vishwakarma ₹15,000 toolkit']
        : ['ठेला/पटरी विक्रेता, ₹10,000 लोन चाहिए', 'छोटी दुकान, ₹50,000 मुद्रा लोन', 'दस्तकार/कारीगर, पीएम विश्वकर्मा योजना'];
    } else {
      followUpQuestion = isEn
        ? `To evaluate statutory eligibility across 157 verified Central & Uttar Pradesh schemes:\n\n` +
          `**Please tell me your state/district, occupation (farmer, student, vendor, retired), and land or income details.**`
        : `157 प्रमाणित सरकारी योजनाओं से सही पात्रता जांचने के लिए:\n\n` +
          `**कृपया अपना जिला/राज्य, पेशा (जैसे किसान, छात्र, दुकानदार, वरिष्ठ नागरिक) और अपनी सामान्य जानकारी बताएं।**`;

      suggestionChips = isEn
        ? ['Farmer with 2 acres in UP', 'College student from UP', 'Senior citizen aged 62', 'Small vendor seeking loan']
        : ['यूपी में किसान (2 एकड़ जमीन)', 'यूपी का छात्र (छात्रवृत्ति)', '60+ वरिष्ठ नागरिक (पेंशन)', 'छोटा दुकानदार (लोन)'];
    }

    return {
      answer: followUpQuestion,
      updatedProfile,
      missingInfo: [],
      evaluatedSchemes: [],
      suggestionChips,
      documentChecklist: [],
    };
  }

  // ── STAGE 2: DETERMINISTIC STATUTORY EVALUATION (UPCST Synopsis Stage 3) ──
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
  };

  const results: SchemeEvaluationResult[] = [];

  for (const s of allSchemes) {
    if (s.verificationStatus === 'DISCONTINUED') continue;

    // Filter out North East regional schemes if user is in UP or general India
    const sName = (s.name || '').toLowerCase();
    const sId = (s.id || '').toLowerCase();
    if (sName.includes('north east') || sId.includes('north_east')) {
      if (userState !== 'Assam' && userState !== 'Sikkim' && userState !== 'Meghalaya' && userState !== 'Manipur') {
        continue;
      }
    }

    const res = evaluateSchemeStatutory(s, evalProfile);
    if (res.status === 'NOT_ELIGIBLE') continue;

    // Filter by relevant category intent
    const scCat = (s.category || '').toLowerCase();
    let matchesIntent = false;

    if (categoryIntent === 'agriculture') {
      matchesIntent = scCat.includes('agri') || scCat.includes('rural') || scCat.includes('farmer') ||
                      sName.includes('kisan') || sName.includes('krishi') || sName.includes('fasal') ||
                      sName.includes('machinery') || sName.includes('mechanization') || sName.includes('krishak') ||
                      sName.includes('urja') || sName.includes('gau');
    } else if (categoryIntent === 'scholarship') {
      matchesIntent = scCat.includes('edu') || scCat.includes('scholarship') || scCat.includes('student') ||
                      sName.includes('scholarship') || sName.includes('chhatravritti') || sName.includes('vidyarthi') ||
                      sName.includes('tablet') || sName.includes('digishakti') || sName.includes('shiksha');
    } else if (categoryIntent === 'pension') {
      matchesIntent = scCat.includes('pension') || scCat.includes('social') || scCat.includes('health') ||
                      sName.includes('pension') || sName.includes('vridha') || sName.includes('ayushman') ||
                      sName.includes('suraksha') || sName.includes('jeevan') || sName.includes('parivarik');
    } else if (categoryIntent === 'vendor') {
      matchesIntent = scCat.includes('business') || scCat.includes('msme') || scCat.includes('urban') ||
                      sName.includes('svanidhi') || sName.includes('mudra') || sName.includes('vishwakarma') ||
                      sName.includes('stand up') || sName.includes('startup') || sName.includes('yuva');
    } else {
      matchesIntent = true;
    }

    if (matchesIntent) {
      results.push(res);
    }
  }

  // Prioritize flagship statutory schemes with high weights
  const flagshipWeight = (id: string, name: string) => {
    const sId = (id + ' ' + name).toLowerCase();
    if (sId.includes('pm_kisan') || sId.includes('pm kisan')) return 1200;
    if (sId.includes('fasal_bima') || sId.includes('pmfby')) return 900;
    if (sId.includes('krishak durghatna') || sId.includes('kdky')) return 850;
    if (sId.includes('mechanization') || sId.includes('smam')) return 800;
    if (sId.includes('kusum') || sId.includes('urja suraksha')) return 750;
    if (sId.includes('kcc') || sId.includes('kisan credit')) return 700;
    if (sId.includes('svanidhi')) return 1200;
    if (sId.includes('mudra')) return 900;
    if (sId.includes('vishwakarma')) return 850;
    if (sId.includes('vridha') || sId.includes('old age')) return 1200;
    if (sId.includes('ayushman') || sId.includes('pmjay')) return 950;
    if (sId.includes('parivarik labh') || sId.includes('nfbs')) return 850;
    if (sId.includes('post matric') || sId.includes('post-matric')) return 1200;
    if (sId.includes('pre matric') || sId.includes('pre-matric')) return 900;
    if (sId.includes('digishakti') || sId.includes('tablet')) return 850;
    return 100;
  };

  results.sort((a, b) => {
    const aWeight = flagshipWeight(a.id, a.name) + (a.status === 'ELIGIBLE' ? 100 : 0);
    const bWeight = flagshipWeight(b.id, b.name) + (b.status === 'ELIGIBLE' ? 100 : 0);
    return bWeight - aWeight;
  });

  const evaluatedSchemes = results.slice(0, 5);

  // Generate Natural Language Guidance & Document Checklist
  const isEn = lang === 'en';
  let answerText = '';
  let suggestionChips: string[] = [];
  let documentChecklist: Array<{ name: string; icon: string; detail?: string }> = [];

  if (categoryIntent === 'agriculture' || updatedProfile.occupation === 'farmer') {
    const landStr = updatedProfile.landAcres
      ? `${updatedProfile.landAcres} acres (~${updatedProfile.landSize} ha)`
      : updatedProfile.landSize ? `${updatedProfile.landSize} hectares` : 'your farmland';
    const stateStr = updatedProfile.district
      ? `${updatedProfile.district}, Uttar Pradesh`
      : 'Uttar Pradesh';

    documentChecklist = [
      { name: 'Aadhaar Card', icon: '🪪', detail: 'Mandatory for PM-KISAN & DBT' },
      { name: 'Khasra-Khatauni', icon: '📜', detail: 'Landholding ownership proof' },
      { name: 'Bank Passbook', icon: '🏦', detail: 'For direct DBT benefit transfer' },
      { name: 'Sowing Certificate', icon: '🌾', detail: 'For crop insurance (PMFBY)' },
    ];

    if (isEn) {
      answerText =
        `Hello! Based on your landholding of **${landStr}** in **${stateStr}**, CivixAI evaluated statutory criteria across verified Central & UP schemes:\n\n` +
        `1. 🏛️ **Government Subsidies & Income Support**:\n` +
        `   • **PM-KISAN**: ₹6,000 annual DBT in 3 installments of ₹2,000 for landholding farmer families.\n` +
        `   • **SMAM / UP Krishi Yantra Subsidy**: 40%–50% subsidy on agricultural machinery (rotavator, cultivator, seed drills).\n\n` +
        `2. 🛡️ **Crop & Accidental Insurance**:\n` +
        `   • **PMFBY (Pradhan Mantri Fasal Bima Yojana)**: Comprehensive risk insurance against natural calamities & crop loss.\n` +
        `   • **UP Mukhyamantri Krishak Durghatna Kalyan Yojana**: Up to ₹5 Lakh accidental social security cover for farmer families.\n\n` +
        `3. 💳 **Institutional Concessional Credit**:\n` +
        `   • **Kisan Credit Card (KCC)**: Short-term crop loans up to ₹3 Lakh at an effective 4% interest rate.\n\n` +
        `Review the verified cards below for statutory criteria, required documents, and official portal links.`;

      suggestionChips = [
        'Yes, I receive PM-KISAN',
        'No, I want fresh application',
        'Tell me about crop insurance (PMFBY)',
        'Tell me about equipment grants (SMAM)'
      ];
    } else {
      answerText =
        `नमस्ते! **${stateStr}** में **${landStr}** कृषि भूमि के आधार पर हमने 157 प्रमाणित सरकारी योजनाओं के नियमों से पात्रता जांची है:\n\n` +
        `1. 🌾 **सरकारी सहायता व सब्सिडी (Grants & Income Support)**:\n` +
        `   • **PM-किसान सम्मान निधि**: ₹6,000 वार्षिक (₹2,000 की 3 किस्तों में) सीधे बैंक खाते में।\n` +
        `   • **कृषि यंत्रीकरण (SMAM) सब्सिडी**: रोटावेटर, कल्टीवेटर व बुवाई यंत्रों पर 40% से 50% तक सरकारी अनुदान।\n\n` +
        `2. 🛡️ **फसल सुरक्षा व बीमा (Insurance)**:\n` +
        `   • **प्रधानमंत्री फसल बीमा योजना (PMFBY)**: ओलावृष्टि, सूखा, जलभराव से नुकसान पर बीमा सुरक्षा।\n` +
        `   • **उ.प्र. मुख्यमंत्री कृषक दुर्घटना कल्याण योजना**: किसान परिवार को ₹5 लाख तक सामाजिक सुरक्षा।\n\n` +
        `3. 💳 **सस्ता कृषि ऋण (Credit)**:\n` +
        `   • **किसान क्रेडिट कार्ड (KCC)**: 4% की रियायती ब्याज दर पर ₹3 लाख तक का फसली ऋण।\n\n` +
        `नीचे दिए गए कार्ड्स में अपनी पात्रता, जरूरी दस्तावेज और आधिकारिक पोर्टल के लिंक देखें।`;

      suggestionChips = [
        'हां, मुझे PM-किसान मिलता है',
        'नया आवेदन कैसे करें?',
        'फसल बीमा (PMFBY) की जानकारी',
        'कृषि यंत्र सब्सिडी के नियम'
      ];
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
        `Review the verified scheme cards below for statutory criteria and nearest Jan Seva Kendra links.`;

      suggestionChips = [
        'Old Age Pension ₹1,000 application process',
        'Ayushman Card hospital list',
        'Required documents for pension',
        'Nearest Jan Seva Kendra'
      ];
    } else {
      answerText =
        `नमस्ते! उत्तर प्रदेश में वरिष्ठ नागरिकों और सामाजिक सुरक्षा के लिए प्रमाणित योजनाएं:\n\n` +
        `1. 👵 **उ.प्र. वृद्धावस्था पेंशन योजना**: 60 वर्ष या उससे अधिक आयु के बीपीएल नागरिकों को ₹1,000 प्रतिमाह (प्रत्येक तिमाही ₹3,000) सीधे बैंक खाते में।\n` +
        `2. 🏥 **आयुष्मान भारत (PM-JAY)**: परिवार को हर साल ₹5 लाख तक का सरकारी व निजी अस्पतालों में कैशलेस इलाज।\n` +
        `3. 🛡️ **राष्ट्रीय पारिवारिक लाभ योजना**: परिवार के मुख्य कमाऊ मुखिया की मृत्यु पर ₹30,000 की एकमुश्त सहायता।\n\n` +
        `नीचे दिए गए कार्ड्स में जरूरी दस्तावेज और आवेदन प्रक्रिया देखें।`;

      suggestionChips = [
        'वृद्धावस्था पेंशन ₹1,000 का फॉर्म कैसे भरें?',
        'आयुष्मान कार्ड कैसे बनवाएं?',
        'पेंशन के लिए जरूरी कागजात',
        'जन सेवा केंद्र पर कैसे जाएं?'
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
        `Check the verified scheme cards below for required documents and direct application portals.`;

      suggestionChips = [
        'How to get PM SVANidhi ₹10,000 loan?',
        'Mudra Loan rules & bank documents',
        'PM Vishwakarma ₹15,000 toolkit info',
        'Required Documents'
      ];
    } else {
      answerText =
        `उत्तर प्रदेश में छोटे व्यापार, रेहड़ी-पटरी व दुकानदारों के लिए प्रमाणित योजनाएं:\n\n` +
        `• 🏪 **पीएम स्वनिधि (PM SVANidhi)**: रेहड़ी-पटरी विक्रेताओं के लिए ₹10,000 से ₹50,000 तक बिना किसी गारंटी के कार्यशील पूंजी ऋण, 7% ब्याज सब्सिडी के साथ।\n` +
        `• 💳 **प्रधानमंत्री मुद्रा योजना (PMMY)**: दुकान व व्यापार के लिए बिना किसी गारंटी के ₹50,000 (शिशु), ₹5 लाख (किशोर) और ₹10 लाख (तरुण) तक का ऋण।\n` +
        `• 🔨 **पीएम विश्वकर्मा योजना**: पारंपरिक कारीगरों और दस्तकारों के लिए 5% रियायती ब्याज पर ₹3 लाख तक का ऋण और ₹15,000 का टूलकिट अनुदान।\n\n` +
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
      : `आपके विवरण के आधार पर हमने प्रमाणित योजनाओं की जांच की है।`;
  }

  // Build recommendations redirect URL
  const params = new URLSearchParams();
  if (updatedProfile.age) params.append('age', String(updatedProfile.age));
  if (updatedProfile.state) params.append('state', updatedProfile.state);
  if (updatedProfile.occupation) params.append('occupation', updatedProfile.occupation);
  if (updatedProfile.annualIncome) params.append('annualIncome', String(updatedProfile.annualIncome));
  if (updatedProfile.hasLand !== undefined) params.append('hasLand', String(updatedProfile.hasLand));
  const redirectUrl = `/recommendations?${params.toString()}`;

  return {
    answer: answerText,
    redirectUrl,
    updatedProfile,
    missingInfo: [],
    evaluatedSchemes,
    suggestionChips,
    documentChecklist,
  };
}
