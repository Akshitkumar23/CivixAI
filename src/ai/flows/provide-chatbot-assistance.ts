'use server';

/**
 * @fileOverview Intelligent Conversational Discovery Flow for CivixAI
 * Extracts structured profile information from Hindi/Hinglish/English queries,
 * asks single relevant follow-up questions, and runs deterministic statutory eligibility evaluation.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { evaluateAllStatutorySchemes, normalizeState, SchemeEvaluationResult } from '@/lib/eligibility-engine';

const EvaluatedSchemeCardSchema = z.object({
  id: z.string(),
  name: z.string(),
  ministry: z.string(),
  category: z.string(),
  benefitType: z.string(),
  benefitAmount: z.string(),
  applicationUrl: z.string(),
  documentsRequired: z.array(z.string()),
  status: z.enum(['ELIGIBLE', 'NEEDS_INFO', 'NOT_ELIGIBLE']),
  confidence: z.number(),
  matchedConditions: z.array(z.string()),
  unmetConditions: z.array(z.string()),
  unknownConditions: z.array(z.string()),
  lastVerifiedDate: z.string(),
});

export type EvaluatedSchemeCard = z.infer<typeof EvaluatedSchemeCardSchema>;

export const ProvideChatbotAssistanceInputSchema = z.object({
  query: z.string().describe('The user query in Hindi, Hinglish, or English.'),
  schemeDetails: z.string().optional().describe('Details about specific schemes to provide context.'),
  currentProfile: z.record(z.any()).optional().describe('Known profile state in the conversation.'),
  conversationHistory: z.array(
    z.object({
      role: z.enum(['user', 'bot']),
      text: z.string(),
    })
  ).optional().describe('Prior conversation messages.'),
});

export type ProvideChatbotAssistanceInput = z.infer<
  typeof ProvideChatbotAssistanceInputSchema
>;

export const ProvideChatbotAssistanceOutputSchema = z.object({
  answer: z.string().describe('The assistant answer in Hindi/Hinglish.'),
  redirectUrl: z.string().optional().describe('URL to view full recommendations.'),
  updatedProfile: z.record(z.any()).optional().describe('Merged user profile state.'),
  missingInfo: z.array(z.string()).optional().describe('List of missing profile fields.'),
  evaluatedSchemes: z.array(EvaluatedSchemeCardSchema).optional().describe('Evaluated statutory scheme results.'),
});

export type ProvideChatbotAssistanceOutput = z.infer<
  typeof ProvideChatbotAssistanceOutputSchema
>;

export async function provideChatbotAssistance(
  input: ProvideChatbotAssistanceInput
): Promise<ProvideChatbotAssistanceOutput> {
  return provideChatbotAssistanceFlow(input);
}

// ── Profile Extraction Prompt ──────────────────────────────────────────────
const extractionPrompt = ai.definePrompt({
  name: 'profileExtractionPrompt',
  input: {
    schema: z.object({
      query: z.string(),
      currentProfile: z.string(),
      history: z.string(),
    }),
  },
  output: {
    schema: z.object({
      extractedState: z.string().nullable().describe('State or district mentioned, e.g. Bijnor, UP'),
      extractedAge: z.number().nullable().describe('Age in years if stated'),
      extractedOccupation: z.string().nullable().describe('Occupation: farmer, student, vendor, retired, employed, unemployed'),
      extractedIncome: z.number().nullable().describe('Annual income in rupees if explicitly stated'),
      extractedLandSize: z.number().nullable().describe('Landholding in hectares or acres if mentioned with numbers'),
      hasLand: z.boolean().nullable().describe('True if user owns or cultivates land'),
      categoryIntent: z.string().describe('Category: agriculture, scholarship, pension, vendor, loan, health, or general'),
      isBPL: z.boolean().nullable().describe('True if BPL, ration card, or poor family mentioned'),
      gender: z.string().nullable().describe('male, female if explicitly stated'),
    }),
  },
  prompt: `You are an accurate intent & demographic entity extractor for Indian civic government schemes.
Analyze the user's latest query in the context of their previous messages and known profile.

CRITICAL RULES:
1. ONLY extract fields if the user explicitly stated them or clearly implied them.
2. If the user mentions "Bijnor", "Lucknow", "UP", extract state as "Uttar Pradesh".
3. If the user mentions "kheti", "kisan", extract occupation as "farmer" and categoryIntent as "agriculture".
4. If the user mentions "chhoti kheti" without a number, set hasLand: true, but leave extractedLandSize as null (never guess numeric hectares!).
5. If the user mentions "student", "BTech", "college", "scholarship", extract occupation as "student" and categoryIntent as "scholarship".
6. If the user mentions age (e.g. "62 saal", "age 65"), extract extractedAge.
7. If the user mentions "dukaan", "rehri", "vendor", extract occupation as "vendor" and categoryIntent as "vendor".

Current Known Profile: {{{currentProfile}}}
Conversation History: {{{history}}}
Latest User Query: {{{query}}}`,
});

// ── Main Flow Implementation ──────────────────────────────────────────────
export const provideChatbotAssistanceFlow = ai.defineFlow(
  {
    name: 'provideChatbotAssistanceFlow',
    inputSchema: ProvideChatbotAssistanceInputSchema,
    outputSchema: ProvideChatbotAssistanceOutputSchema,
  },
  async (input) => {
    const rawQuery = (input.query || '').trim();
    const currentProfile: Record<string, any> = { ...(input.currentProfile || {}) };
    const history = input.conversationHistory || [];

    // Fallback heuristic extraction if Genkit fails
    let extractedState = currentProfile.state || null;
    let extractedAge = currentProfile.age || null;
    let extractedOccupation = currentProfile.occupation || null;
    let extractedIncome = currentProfile.annualIncome || null;
    let extractedLandSize = currentProfile.landSize || null;
    let hasLand = currentProfile.hasLand !== undefined ? currentProfile.hasLand : null;
    let categoryIntent = currentProfile.categoryIntent || 'general';
    let isBPL = currentProfile.isBPL !== undefined ? currentProfile.isBPL : null;
    let gender = currentProfile.gender || null;

    try {
      const historyStr = history.map((m) => `${m.role}: ${m.text}`).slice(-4).join('\n');
      const profileStr = JSON.stringify(currentProfile);

      const extractionRes = await extractionPrompt({
        query: rawQuery,
        currentProfile: profileStr,
        history: historyStr,
      });

      if (extractionRes.output) {
        const out = extractionRes.output;
        if (out.extractedState) extractedState = out.extractedState;
        if (out.extractedAge !== null) extractedAge = out.extractedAge;
        if (out.extractedOccupation) extractedOccupation = out.extractedOccupation;
        if (out.extractedIncome !== null) extractedIncome = out.extractedIncome;
        if (out.extractedLandSize !== null) extractedLandSize = out.extractedLandSize;
        if (out.hasLand !== null) hasLand = out.hasLand;
        if (out.categoryIntent) categoryIntent = out.categoryIntent;
        if (out.isBPL !== null) isBPL = out.isBPL;
        if (out.gender) gender = out.gender;
      }
    } catch (err) {
      console.warn('Genkit entity extraction warning, using regex fallback:', err);
      // Deterministic Regex fallback
      const lower = rawQuery.toLowerCase();
      if (lower.includes('bijnor') || lower.includes('lucknow') || lower.includes('up') || lower.includes('uttar pradesh')) {
        extractedState = 'Uttar Pradesh';
      }
      if (lower.includes('kisan') || lower.includes('kheti') || lower.includes('farmer') || lower.includes('fasal')) {
        extractedOccupation = 'farmer';
        categoryIntent = 'agriculture';
        if (hasLand === null) hasLand = true;
      }
      if (lower.includes('student') || lower.includes('btech') || lower.includes('scholarship') || lower.includes('padhai')) {
        extractedOccupation = 'student';
        categoryIntent = 'scholarship';
      }
      if (lower.includes('pension') || lower.includes('senior') || lower.includes('vridha') || lower.includes('bujurg')) {
        categoryIntent = 'pension';
      }
      if (lower.includes('vendor') || lower.includes('dukan') || lower.includes('shop') || lower.includes('rehri') || lower.includes('rehdi')) {
        extractedOccupation = 'vendor';
        categoryIntent = 'vendor';
      }

      const ageMatch = lower.match(/(\d{2})\s*(?:saal|sal|varsh|years|age)/);
      if (ageMatch) extractedAge = parseInt(ageMatch[1], 10);

      const landMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:hectare|acre|bigha|hektar)/);
      if (landMatch) {
        extractedLandSize = parseFloat(landMatch[1]);
        hasLand = true;
      }
    }

    // Update merged profile
    const updatedProfile: Record<string, any> = {
      ...currentProfile,
      state: extractedState ? normalizeState(extractedState) : currentProfile.state,
      age: extractedAge ?? currentProfile.age,
      occupation: extractedOccupation ?? currentProfile.occupation,
      annualIncome: extractedIncome ?? currentProfile.annualIncome,
      landSize: extractedLandSize ?? currentProfile.landSize,
      hasLand: hasLand ?? currentProfile.hasLand,
      categoryIntent: categoryIntent || currentProfile.categoryIntent,
      isBPL: isBPL ?? currentProfile.isBPL,
      gender: gender ?? currentProfile.gender,
    };

    // ── Missing Information Detection ──
    const missingInfo: string[] = [];

    if (categoryIntent === 'agriculture' || updatedProfile.occupation === 'farmer') {
      if (updatedProfile.landSize === undefined || updatedProfile.landSize === null) {
        missingInfo.push('कृषि भूमि का रकबा (Landholding in Hectares/Acres)');
      }
      if (updatedProfile.age === undefined) {
        missingInfo.push('आपकी आयु (Age)');
      }
    } else if (categoryIntent === 'scholarship' || updatedProfile.occupation === 'student') {
      if (updatedProfile.annualIncome === undefined) {
        missingInfo.push('पारिवारिक वार्षिक आय (Family Income)');
      }
      if (!updatedProfile.state) {
        missingInfo.push('गृह राज्य (State of Domicile)');
      }
    } else if (categoryIntent === 'pension' || (updatedProfile.age && updatedProfile.age >= 60)) {
      if (updatedProfile.age === undefined) {
        missingInfo.push('आपकी सटीक आयु (Age in years)');
      }
      if (updatedProfile.annualIncome === undefined && updatedProfile.isBPL === undefined) {
        missingInfo.push('आय या BPL स्थिति (Income / BPL status)');
      }
    } else if (categoryIntent === 'vendor' || updatedProfile.occupation === 'vendor') {
      if (!updatedProfile.state) {
        missingInfo.push('दुकान/कारोबार का स्थान (City / State)');
      }
      if (updatedProfile.age === undefined) {
        missingInfo.push('आपकी आयु (Age)');
      }
    }

    // ── Check if We Should Ask Follow-up OR Evaluate ──
    // If it's the very first turn and critical info is missing, ask ONE targeted question
    const isFirstTurn = history.length <= 1;
    const shouldAskFollowUp = isFirstTurn && missingInfo.length > 0 && !rawQuery.toLowerCase().includes('sab batao') && !rawQuery.toLowerCase().includes('all');

    if (shouldAskFollowUp) {
      let followUpQuestion = '';

      if (categoryIntent === 'agriculture') {
        followUpQuestion = `नमस्ते! उत्तर प्रदेश में किसानों के लिए कई योजनाएं (जैसे PM-किसान, फसल बीमा, किसान क्रेडिट कार्ड) उपलब्ध हैं। सही पात्रता जांचने के लिए, **क्या आप बता सकते हैं कि आपके पास कितनी कृषि भूमि (landholding) है** (जैसे 1 हेक्टेयर, 2 एकड़ या बटाईदार)?`;
      } else if (categoryIntent === 'scholarship') {
        followUpQuestion = `नमस्ते! छात्रों के लिए प्री-मैट्रिक, पोस्ट-मैट्रिक और उच्च शिक्षा छात्रवृत्ति योजनाएं उपलब्ध हैं। आपकी सही योजना पहचानने के लिए, **क्या आप बता सकते हैं कि आपकी पारिवारिक वार्षिक आय (Annual Family Income) कितनी है** (जैसे ₹1.5 लाख से कम या अधिक)?`;
      } else if (categoryIntent === 'pension') {
        followUpQuestion = `नमस्ते! वरिष्ठ नागरिकों के लिए वृद्धावस्था पेंशन और स्वास्थ्य सुरक्षा योजनाएं उपलब्ध हैं। सटीक पात्रता के लिए, **कृपया अपनी आयु और क्या आपका परिवार बीपीएल (BPL) श्रेणी में आता है**, यह बताएं।`;
      } else if (categoryIntent === 'vendor') {
        followUpQuestion = `नमस्ते! छोटे दुकानदारों और रेहड़ी-पटरी विक्रेताओं के लिए पीएम स्वनिधि (PM SVANidhi) और मुद्रा लोन जैसी महत्वपूर्ण योजनाएं हैं। **क्या आपका कारोबार शहरी क्षेत्र में है और आपको कार्यशील पूंजी (working capital loan) की आवश्यकता है?**`;
      } else {
        followUpQuestion = `नमस्ते! आपकी सहायता के लिए हम तैयार हैं। सही सरकारी योजनाओं की जांच करने के लिए, **कृपया अपना राज्य, आयु और पेशा (Occupation) बताएं।**`;
      }

      return {
        answer: followUpQuestion,
        updatedProfile,
        missingInfo,
        evaluatedSchemes: [],
      };
    }

    // ── Deterministic Statutory Evaluation ──
    const summary = evaluateAllStatutorySchemes(updatedProfile, categoryIntent);
    const evaluatedSchemes = summary.results;

    // Generate Natural Language Guidance in Hindi/Hinglish
    let answerText = '';

    if (evaluatedSchemes.length > 0) {
      const topScheme = evaluatedSchemes[0];
      const eligibleSchemes = evaluatedSchemes.filter((s) => s.status === 'ELIGIBLE');
      const needsInfoSchemes = evaluatedSchemes.filter((s) => s.status === 'NEEDS_INFO');

      answerText += `हमने आपके विवरण के आधार पर प्रमाणित सरकारी नियमों से पात्रता की जांच की है:\n\n`;

      if (eligibleSchemes.length > 0) {
        answerText += `✅ **पात्र योजनाएं (${eligibleSchemes.length}):** आप **${eligibleSchemes.map((s) => s.name).join(', ')}** के लिए प्राथमिक शर्तों को पूरा करते हैं।\n`;
      }

      if (needsInfoSchemes.length > 0) {
        answerText += `ℹ️ **अतिरिक्त जानकारी आवश्यक (${needsInfoSchemes.length}):** **${needsInfoSchemes.map((s) => s.name).join(', ')}** के लिए कुछ विभागीय शर्तों की पुष्टि आवश्यक है।\n`;
      }

      answerText += `\nनीचे प्रत्येक योजना के आवश्यक दस्तावेज और आधिकारिक आवेदन लिंक दिए गए हैं।\n\n`;
      answerText += `*नोट: यह मार्गदर्शन नियमों पर आधारित संभावित पात्रता है। अंतिम स्वीकृति संबंधित सरकारी विभाग द्वारा की जाएगी।*`;
    } else {
      answerText = `आपके दिए गए विवरण के आधार पर अभी कोई सटीक मेल नहीं मिला। आप अपने विवरण (जैसे सटीक राज्य, आयु, पेशा) को अपडेट करके पुनः जांच सकते हैं।`;
    }

    // Build URL for full recommendations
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
      missingInfo,
      evaluatedSchemes,
    };
  }
);
