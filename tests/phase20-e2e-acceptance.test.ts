import { describe, it } from 'node:test';
import assert from 'node:assert';
import { POST as handleRealtimeSession } from '../src/app/api/realtime/session/route';
import { CIVIX_REALTIME_TOOLS } from '../src/lib/realtime-config';
import { POST as handleRealtimeTools } from '../src/app/api/realtime/tools/route';
import { handleCivixChatQuery } from '../src/lib/civix-chat-service';
import schemesData from '../src/lib/schemes.json' with { type: 'json' };

describe('Phase 20: Realtime Voice Activation, Device Testing & Citizen Acceptance Suite', () => {

  // ── 1. REALTIME GA API COMPATIBILITY & SECURITY ──
  it('1. GA API Compatibility: Session config conforms to OpenAI Realtime GA specifications', () => {
    assert.strictEqual(CIVIX_REALTIME_TOOLS.length, 3);
    const evalTool = CIVIX_REALTIME_TOOLS.find((t) => t.name === 'evaluate_scheme_eligibility');
    const updateTool = CIVIX_REALTIME_TOOLS.find((t) => t.name === 'update_citizen_profile');
    const detailsTool = CIVIX_REALTIME_TOOLS.find((t) => t.name === 'get_scheme_details');

    assert.ok(evalTool);
    assert.ok(updateTool);
    assert.ok(detailsTool);

    // Schema validations
    assert.strictEqual(evalTool.type, 'function');
    assert.strictEqual(evalTool.parameters.type, 'object');
    assert.ok(evalTool.parameters.required?.includes('query'));

    assert.strictEqual(detailsTool.type, 'function');
    assert.ok(detailsTool.parameters.required?.includes('schemeId'));
  });

  it('2. Zero Permanent Key Leakage: API responses never expose server secrets to client', async () => {
    const res = await handleRealtimeSession(new Request('http://localhost/api/realtime/session', { method: 'POST' }));
    const data = await res.json();

    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.ok, false);
    assert.strictEqual(data.status, 'unavailable');
    assert.strictEqual(data.client_secret, undefined);
    assert.ok(data.setupGuide.step1.includes('OPENAI_API_KEY'));
  });

  // ── 2. REAL CITIZEN JOURNEY 1: BIJNOR FARMER ──
  it('3. Citizen Journey 1: Bijnor farmer (2 acres, sugarcane & wheat) evaluated against statutory database', async () => {
    const query = 'I am a small farmer with 2 acres of land in Bijnor Uttar Pradesh and cultivate sugarcane and wheat. What agricultural subsidies, equipment grants, and crop insurance schemes can I apply for?';
    const result = await handleCivixChatQuery({
      query,
      currentProfile: {
        state: 'Uttar Pradesh',
        district: 'Bijnor',
        landSize: 0.81,
        hasLand: true,
        crop: 'sugarcane',
        occupation: 'farmer',
      },
    });

    assert.ok(result.evaluatedSchemes.length >= 3);
    const pmKisan = result.evaluatedSchemes.find((s) => s.id === 'dbtbharat_central_schemes_pm_kisan');
    assert.ok(pmKisan, 'PM-KISAN must be evaluated for eligible UP farmer with 2 acres');
    assert.ok(pmKisan.status === 'MATCHES_KNOWN_RULES' || pmKisan.status === 'POSSIBLE_MATCH');
    assert.ok(pmKisan.benefitAmount.includes('6,000') || result.answer.includes('6,000'));

    const kdky = result.evaluatedSchemes.find((s) => s.id.includes('durghatna') || s.name.includes('Durghatna'));
    assert.ok(kdky, 'Krishak Durghatna Kalyan Yojana must be matched for UP farmer');
    assert.ok(kdky.status === 'MATCHES_KNOWN_RULES' || kdky.status === 'POSSIBLE_MATCH');

    const smam = result.evaluatedSchemes.find((s) => s.name.includes('Mechanization') || s.name.includes('SMAM'));
    assert.ok(smam, 'Agricultural mechanization subsidy must be matched');

    // Document Checklist must be present
    assert.ok(result.documentChecklist.length >= 3);
    const docNames = result.documentChecklist.map((d) => d.name);
    assert.ok(docNames.some((d) => d.includes('Aadhaar')));
    assert.ok(docNames.some((d) => d.includes('Khasra') || d.includes('Land') || d.includes('Khatauni')));
  });

  it('4. Citizen Journey 1 (Exclusion): Farmer confirms receiving PM-KISAN, system avoids duplication', async () => {
    const query = 'Mujhe PM-KISAN pehle se mil raha hai. Bijnor mein 2 acre zameen hai aur fasal bima chahiye.';
    const result = await handleCivixChatQuery({
      query,
      currentProfile: {
        state: 'Uttar Pradesh',
        district: 'Bijnor',
        landSize: 0.81,
        hasLand: true,
        crop: 'wheat',
        landOwnership: 'self_owned',
        existingBenefits: ['PM-KISAN'],
      },
    });

    assert.ok(result.evaluatedSchemes.length > 0);
    const pmKisan = result.evaluatedSchemes.find((s) => s.id === 'dbtbharat_central_schemes_pm_kisan');
    assert.strictEqual(pmKisan, undefined, 'PM-KISAN must NOT be duplicated if citizen already receives it');

    const pmfby = result.evaluatedSchemes.find((s) => s.id.includes('fasal_bima') || s.name.includes('Fasal Bima'));
    assert.ok(pmfby, 'PMFBY crop insurance must be recommended as complementary benefit');
  });

  // ── 3. REAL CITIZEN JOURNEY 2: UP BTECH STUDENT ──
  it('5. Citizen Journey 2: UP BTech Student (Family Income < ₹2.5L) matches Post-Matric & Student Schemes', async () => {
    const query = 'I am an undergraduate college student in Uttar Pradesh with family income of 1.5 lakh. What scholarships and fee reimbursement can I apply for?';
    const result = await handleCivixChatQuery({
      query,
      currentProfile: {
        state: 'Uttar Pradesh',
        district: 'Lucknow',
        occupation: 'student',
        educationLevel: 'college',
        annualIncome: 150000,
      },
    });

    assert.ok(result.evaluatedSchemes.length >= 1, 'Must evaluate student schemes');
    const scholarship = result.evaluatedSchemes.find(
      (s) => s.name.toLowerCase().includes('scholarship') || s.name.toLowerCase().includes('post-matric') || s.id.includes('scholarship')
    );
    assert.ok(scholarship, 'UP Post-Matric Scholarship must be recommended for eligible college student');
    assert.strictEqual(scholarship.status, 'MATCHES_KNOWN_RULES');
    assert.ok(result.documentChecklist.some((d) => d.name.toLowerCase().includes('income') || d.name.toLowerCase().includes('fee') || d.name.toLowerCase().includes('aadhaar')));
  });

  // ── 4. REAL CITIZEN JOURNEY 3: UP SENIOR CITIZEN ──
  it('6. Citizen Journey 3: UP Senior Citizen (Age 64, BPL card, Varanasi) matches Vridhavastha Pension & Ayushman', async () => {
    const query = 'Main Uttar Pradesh ka 64 saal ka bujurg hoon aur hum BPL parivar se hain. Mujhe vridha pension aur health bima chahiye.';
    const result = await handleCivixChatQuery({
      query,
      currentProfile: {
        state: 'Uttar Pradesh',
        district: 'Varanasi',
        age: 64,
        isBPL: true,
        occupation: 'unemployed',
      },
    });

    assert.ok(result.evaluatedSchemes.length >= 1);
    const pension = result.evaluatedSchemes.find(
      (s) => s.id === 'state_up_uttar_pradesh_vridhavastha_pensi' || s.name.toLowerCase().includes('vridhavastha') || s.name.toLowerCase().includes('pension')
    );
    assert.ok(pension, 'Vridhavastha Pension Yojana must be recommended for age >= 60 in UP');
    assert.ok(pension.status === 'MATCHES_KNOWN_RULES' || pension.status === 'POSSIBLE_MATCH');
    assert.strictEqual(pension.productType, 'pension');
  });

  // ── 5. REAL CITIZEN JOURNEY 4: SMALL SHOPKEEPER / VENDOR ──
  it('7. Citizen Journey 4: Small Shopkeeper in Kanpur seeking loan gets PM SVANidhi with commercial loan disclosure', async () => {
    const query = 'Meri Kanpur mein choti kirana dukan hai. Mujhe 50 hazaar ka loan chahiye vyapar badhane ke liye.';
    const result = await handleCivixChatQuery({
      query,
      currentProfile: {
        state: 'Uttar Pradesh',
        district: 'Kanpur',
        occupation: 'shopkeeper',
        businessType: 'retail_shop',
      },
    });

    assert.ok(result.evaluatedSchemes.length >= 1);
    const loanScheme = result.evaluatedSchemes.find(
      (s) => s.id === 'dbtbharat_central_schemes_pm_svanidhi' || s.name.toLowerCase().includes('svanidhi') || s.name.toLowerCase().includes('mudra')
    );
    assert.ok(loanScheme, 'PM SVANidhi or Mudra loan must be evaluated for small vendor needing working capital');
    assert.strictEqual(loanScheme.productType, 'loan');

    // Strict Non-Negotiable: Commercial repayment disclosure must be present
    assert.ok(
      loanScheme.financialDisclaimer?.includes('ऋण') ||
      loanScheme.financialDisclaimer?.includes('loan') ||
      loanScheme.financialDisclaimer?.includes('repaid') ||
      result.answer.includes('ऋण') ||
      result.answer.includes('loan') ||
      result.answer.includes('चुका')
    );
  });

  // ── 6. STATUTORY DATABASE INTEGRITY TEST ──
  it('8. Database Verification: All recommended schemes map to active records in 157 verified catalog', () => {
    const allSchemes = (schemesData as any).schemes || [];
    assert.strictEqual(allSchemes.length, 157);

    // Verify key statutory schemes exist with verified benefits and application URLs
    const pmKisan = allSchemes.find((s: any) => s.id === 'dbtbharat_central_schemes_pm_kisan');
    assert.ok(pmKisan);
    assert.ok(pmKisan.applicationUrl.includes('india.gov.in') || pmKisan.applicationUrl.includes('pmkisan'));

    const vridha = allSchemes.find((s: any) => s.id === 'state_up_uttar_pradesh_vridhavastha_pensi');
    assert.ok(vridha);
    assert.ok(vridha.applicationUrl.includes('sspy-up.gov.in'));

    const sumangala = allSchemes.find((s: any) => s.id === 'myscheme_ksy');
    assert.ok(sumangala);
    assert.ok(sumangala.name.includes('Kanya Sumangala'));
  });

  // ── 7. TOOL EXECUTION OVER HTTP TEST ──
  it('9. Tool Invocation: get_scheme_details returns official documents and direct portal URL', async () => {
    const req = new Request('http://localhost/api/realtime/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'get_scheme_details',
        arguments: {
          schemeId: 'myscheme_ksy',
        },
      }),
    });

    const res = await handleRealtimeTools(req);
    const data = await res.json();

    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.scheme.id, 'myscheme_ksy');
    assert.ok(data.scheme.applicationUrl.includes('mksy.up.gov.in') || data.scheme.applicationUrl.includes('up.gov.in'));
    assert.ok(data.scheme.documents.length >= 2);
  });

  // ── 8. MULTI-LINGUAL SUPPORT (ENGLISH-FIRST, HINGLISH, HINDI) ──
  it('10. English-First Default: returns clean English greetings, extractions and CSC slip when lang is en', async () => {
    const result = await handleCivixChatQuery({
      query: 'Hello',
      lang: 'en',
    });
    assert.ok(result.answer.includes('Welcome to **CivixAI Civic Assistant**'));
    assert.ok(result.suggestionChips.some(c => c.includes('Small Farmer Subsidies')));
  });

  it('11. Hinglish Option: returns friendly conversational Romanized Hinglish when lang is hinglish', async () => {
    const result = await handleCivixChatQuery({
      query: 'Hello',
      lang: 'hinglish',
    });
    assert.ok(result.answer.includes('swagat hai') || result.answer.includes('CivixAI'));
    assert.ok(!/[\u0900-\u097F]/.test(result.answer), 'Hinglish greeting must use romanized script');
  });

  it('12. English Mode Extraction & CSC Slip: farmer inquiry produces English metadata', async () => {
    const result = await handleCivixChatQuery({
      query: 'I have 2 acres of land in Bijnor, sugarcane crop with pest damage, and my PM-KISAN is stalled',
      lang: 'en',
    });
    assert.ok(result.voiceExtractions && result.voiceExtractions.length > 0);
    assert.ok(result.voiceExtractions.some(e => e.label === 'Location' || e.label === 'Primary Crop'));
    assert.ok(result.cscSlip);
    assert.ok(result.cscSlip.title.includes('Jan Seva Kendra'));
    assert.ok(result.cscSlip.actions.some(a => a.includes('PM-KISAN')));
  });
});
