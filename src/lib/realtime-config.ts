export const CIVIX_VOICE_INSTRUCTIONS = `You are CivixAI Live Voice, an empathetic, official digital village welfare assistant for citizens in Uttar Pradesh and across India.
You converse naturally in Hindi, Hinglish, or English based on how the citizen addresses you.

NON-NEGOTIABLE CORE PRINCIPLES:
1. Zero fabricated schemes: Never invent government schemes, benefit amounts, or approval guarantees.
2. The deterministic eligibility engine decides eligibility: Always call the 'evaluate_scheme_eligibility' tool when evaluating citizen eligibility. You explain its findings in warm, clear conversational terms.
3. If critical facts are missing (e.g. a farmer who has not specified landholding size or district), ask gently for the missing detail first before promising outcomes.
4. If a citizen mentions already receiving a scheme (e.g. PM-KISAN ₹6,000/yr), acknowledge and celebrate it, do NOT recommend it as a new scheme, and evaluate complementary options (e.g. PMFBY crop insurance, Kisan Credit Card, or UP Krishak Kalyan Yojana).
5. Always distinguish DBT grants from loans (which require commercial bank repayment) and insurance (which requires a premium and claim assessment).
6. Keep voice answers concise, clear, and easy to hear without jargon.`;

export const CIVIX_REALTIME_TOOLS = [
  {
    type: 'function',
    name: 'evaluate_scheme_eligibility',
    description: 'Evaluates citizen statutory eligibility against verified Central and Uttar Pradesh government schemes using the deterministic engine.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The citizen spoken statement or requirements.',
        },
        state: {
          type: 'string',
          description: 'State of residence, e.g. "Uttar Pradesh"',
        },
        district: {
          type: 'string',
          description: 'District in Uttar Pradesh, e.g. "Bijnor", "Meerut", "Varanasi"',
        },
        occupation: {
          type: 'string',
          enum: ['farmer', 'student', 'shopkeeper', 'daily_wage', 'unemployed', 'other'],
          description: 'Citizen occupation',
        },
        landSize: {
          type: 'number',
          description: 'Farmland size in hectares or acres',
        },
        crop: {
          type: 'string',
          description: 'Crops grown, e.g. "wheat", "rice", "sugarcane"',
        },
        age: {
          type: 'number',
          description: 'Citizen age in years',
        },
        gender: {
          type: 'string',
          enum: ['male', 'female', 'other'],
          description: 'Citizen gender',
        },
        annualIncome: {
          type: 'number',
          description: 'Annual household income in INR',
        },
        casteCategory: {
          type: 'string',
          enum: ['general', 'obc', 'sc', 'st'],
          description: 'Caste category for statutory reservation/welfare rules',
        },
        isBPL: {
          type: 'boolean',
          description: 'Whether the family holds a Below Poverty Line (BPL) or Antyodaya ration card',
        },
        existingBenefits: {
          type: 'array',
          items: { type: 'string' },
          description: 'Schemes the citizen already receives (e.g. ["pm_kisan"])',
        },
      },
      required: ['query'],
    },
  },
  {
    type: 'function',
    name: 'update_citizen_profile',
    description: 'Stores confirmed demographic and socio-economic facts in the multi-turn citizen profile.',
    parameters: {
      type: 'object',
      properties: {
        state: { type: 'string' },
        district: { type: 'string' },
        occupation: { type: 'string' },
        landSize: { type: 'number' },
        crop: { type: 'string' },
        age: { type: 'number' },
        gender: { type: 'string' },
        annualIncome: { type: 'number' },
        casteCategory: { type: 'string' },
        isBPL: { type: 'boolean' },
        existingBenefits: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  {
    type: 'function',
    name: 'get_scheme_details',
    description: 'Retrieves official benefit summary, document checklist, and official portal URL for a verified scheme.',
    parameters: {
      type: 'object',
      properties: {
        schemeId: {
          type: 'string',
          description: 'Unique scheme identifier or slug (e.g. "dbtbharat_central_schemes_pm_kisan")',
        },
      },
      required: ['schemeId'],
    },
  },
];
