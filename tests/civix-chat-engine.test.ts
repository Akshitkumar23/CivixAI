import test from 'node:test';
import assert from 'node:assert/strict';
import { handleCivixChatQuery, type CivixChatOutput } from '../src/lib/civix-chat-service';
import { POST } from '../src/app/api/chat/route';

let requestCounter = 1;

function makeJsonPostRequest(payload: unknown): Request {
  const ip = `198.51.100.${requestCounter++}`;
  return new Request('http://localhost:3000/api/chat', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: JSON.stringify(payload),
  });
}

function makeRawPostRequest(rawBody: string): Request {
  const ip = `198.51.100.${requestCounter++}`;
  return new Request('http://localhost:3000/api/chat', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: rawBody,
  });
}

test('Stage 0 greeting in en, hinglish, and hi avoids scheme dumps and adapts language', async () => {
  const enRes = await handleCivixChatQuery({ query: 'Hello', lang: 'en' });
  assert.equal(enRes.evaluatedSchemes.length, 0);
  assert.equal(enRes.documentChecklist.length, 0);
  assert.ok(enRes.suggestionChips.length >= 3);
  assert.match(enRes.answer, /hello|welcome|civixai/i);
  assert.ok(!/[\u0900-\u097F]/.test(enRes.answer), 'English greeting should not contain Devanagari text');

  const hinglishRes = await handleCivixChatQuery({ query: 'Namaste', lang: 'hinglish' });
  assert.equal(hinglishRes.evaluatedSchemes.length, 0);
  assert.ok(hinglishRes.suggestionChips.length >= 3);
  assert.match(hinglishRes.answer, /namaste|swagat|madad/i);
  assert.ok(!/[\u0900-\u097F]/.test(hinglishRes.answer), 'Hinglish greeting should not contain Devanagari text');

  const hiRes = await handleCivixChatQuery({ query: 'नमस्ते', lang: 'hi' });
  assert.equal(hiRes.evaluatedSchemes.length, 0);
  assert.ok(hiRes.suggestionChips.length >= 3);
  assert.match(hiRes.answer, /[\u0900-\u097F]/, 'Hindi greeting should use Devanagari script');

  const httpRes = await POST(makeJsonPostRequest({ query: 'Hi', lang: 'en' }));
  assert.equal(httpRes.status, 200);
  const body = (await httpRes.json()) as CivixChatOutput;
  assert.equal(body.evaluatedSchemes.length, 0);
  assert.ok(body.suggestionChips.length >= 3);
  assert.match(body.answer, /hello|welcome|civixai/i);
});

test('Stage 3 low-literacy assistance guides citizen to voice read-aloud and CSC/Jan Seva Kendra', async () => {
  const hiAssist = await handleCivixChatQuery({ query: 'Mujhe padhna nahi aata', lang: 'hi' });
  assert.equal(hiAssist.evaluatedSchemes.length, 0);
  assert.ok(hiAssist.documentChecklist.length >= 2);
  assert.ok(hiAssist.suggestionChips.length > 0);
  assert.match(hiAssist.answer, /CSC|जन सेवा केंद्र/i);
  assert.match(hiAssist.answer, /1800-180-1551/);

  const enAssist = await handleCivixChatQuery({ query: 'Mujhe padhna nahi aata', lang: 'en' });
  assert.equal(enAssist.evaluatedSchemes.length, 0);
  assert.match(enAssist.answer, /Jan Seva Kendra|CSC/i);
  assert.match(enAssist.answer, /1800-180-1551/);
});

test('One-shot Bijnor sugarcane farmer with pest damage and stalled PM-KISAN returns recovery, PMFBY, CSC slip, and extractions', async () => {
  const query = 'I have 2 acres of self-owned land in Bijnor, sugarcane has pest damage and my PM-KISAN installment is stalled';
  const res = await handleCivixChatQuery({ query, lang: 'en' });

  assert.equal(res.structuredProfile.location.district, 'Bijnor');
  assert.equal(res.structuredProfile.location.state, 'Uttar Pradesh');
  assert.equal(res.structuredProfile.occupation, 'farmer');
  assert.equal(res.structuredProfile.crop, 'sugarcane');
  assert.equal(res.structuredProfile.landholding?.value, 2);
  assert.equal(res.structuredProfile.landholding?.ownership, 'self_owned');
  assert.equal(res.updatedProfile.hasPmKisanStalled, true);
  assert.equal(res.updatedProfile.cropDistress, true);

  const hasPmKisanRecovery = res.evaluatedSchemes.some(
    (s) => /pm[-_ ]?kisan/i.test(s.name + ' ' + s.id) && /e-?kyc|reinstatement|recovery|stalled/i.test(s.name + ' ' + s.id + ' ' + s.statusLabel)
  );
  assert.ok(hasPmKisanRecovery, 'Expected PM-KISAN e-KYC recovery recommendation');

  const hasPmfby = res.evaluatedSchemes.some((s) => /fasal bima|pmfby/i.test(s.name + ' ' + s.id));
  assert.ok(hasPmfby, 'Expected PMFBY crop insurance recommendation');

  assert.ok(res.cscSlip, 'Expected CSC token slip data');
  assert.match(res.cscSlip.tokenNumber, /^CIVIX-CSC-\d+/);
  assert.match(res.cscSlip.location, /Bijnor/i);
  assert.ok(res.cscSlip.actions.some((a) => /pm-?kisan|e-?kyc/i.test(a)));
  assert.ok(res.cscSlip.actions.some((a) => /pmfby|crop|pest|sugarcane/i.test(a)));
  assert.ok(res.cscSlip.documentsToCarry.length >= 2);

  assert.ok(Array.isArray(res.voiceExtractions) && res.voiceExtractions.length >= 4);
  const extractionText = res.voiceExtractions.map((v) => `${v.label}: ${v.value}`).join(' | ');
  assert.match(extractionText, /Bijnor/i);
  assert.match(extractionText, /2\s*Acres/i);
  assert.match(extractionText, /Sugarcane/i);
  assert.match(extractionText, /PM-KISAN|e-KYC|Stalled/i);

  const httpRes = await POST(makeJsonPostRequest({ query, lang: 'en' }));
  assert.equal(httpRes.status, 200);
  const httpBody = (await httpRes.json()) as CivixChatOutput;
  assert.equal(httpBody.updatedProfile.hasPmKisanStalled, true);
  assert.ok(httpBody.cscSlip?.tokenNumber.startsWith('CIVIX-CSC-'));
});

test('material facts from a conversational voice-style entry require confirmation before evaluation', async () => {
  const query = 'I have 2 acres of self-owned land in Bijnor, sugarcane has pest damage and my PM-KISAN installment is stalled';
  const pending = await handleCivixChatQuery({
    query,
    lang: 'en',
    requireProfileConfirmation: true,
  });

  assert.equal(pending.requiresProfileConfirmation, true);
  assert.equal(pending.evaluatedSchemes.length, 0, 'recommendations must wait for confirmation');
  assert.equal(pending.confirmationQuery, query);
  assert.ok(pending.voiceExtractions?.some((item) => /location/i.test(item.label)));
  assert.ok(pending.voiceExtractions?.some((item) => /landholding/i.test(item.label)));

  const confirmed = await handleCivixChatQuery({
    query,
    lang: 'en',
    currentProfile: pending.updatedProfile,
    requireProfileConfirmation: true,
    confirmVoiceProfile: true,
  });

  assert.notEqual(confirmed.requiresProfileConfirmation, true);
  assert.ok(confirmed.evaluatedSchemes.length > 0, 'confirmed details should unlock evaluation');
  assert.ok(confirmed.evaluatedSchemes.some((scheme) => /pmfby|fasal bima/i.test(scheme.name + ' ' + scheme.id)));
});

test('existing complete Flow profile still requires backend handoff instead of local scheme cards', async () => {
  const existingProfile = {
    age: 64,
    annualIncome: 100000,
    state: 'Uttar Pradesh',
    occupation: 'retired',
    isBPL: true,
  };

  const response = await handleCivixChatQuery({
    query: 'Please check my saved profile again',
    lang: 'en',
    currentProfile: existingProfile,
    requireProfileConfirmation: true,
  });

  assert.equal(response.requiresProfileConfirmation, true);
  assert.equal(response.evaluatedSchemes.length, 0, 'chat must not render local heuristic schemes');
  assert.equal(response.confirmationQuery, 'Please check my saved profile again');
  assert.match(response.answer, /authoritative recommendation service/i);
});

test('Student journey in UP with income under 2.5L surfaces scholarships and DigiShakti', async () => {
  const res = await handleCivixChatQuery({
    query: 'I am a BTech student aged 20 in Uttar Pradesh with annual family income of 1.5 lakh',
    lang: 'en',
  });

  assert.equal(res.structuredProfile.occupation, 'student');
  assert.equal(res.structuredProfile.location.state, 'Uttar Pradesh');
  assert.ok((res.structuredProfile.annualIncome ?? Infinity) < 250000);
  assert.ok(res.evaluatedSchemes.length > 0);
  assert.ok(
    res.evaluatedSchemes.some((s) => /scholarship/i.test(s.name)),
    'Expected scholarship schemes in evaluatedSchemes'
  );
  assert.ok(
    res.evaluatedSchemes.some((s) => /digishakti|swami vivekananda|tablet|smartphone/i.test(s.name)) ||
      /digishakti/i.test(res.answer),
    'Expected DigiShakti free tablet/smartphone guidance for UP student'
  );
  assert.match(res.answer, /scholarship/i);
  assert.ok(res.documentChecklist.length >= 2);
});

test('Senior citizen aged 64 with BPL qualifies for Vridhavastha Pension and Ayushman Bharat', async () => {
  const res = await handleCivixChatQuery({
    query: 'I am 64 years old in Uttar Pradesh with a BPL ration card looking for old age pension',
    lang: 'en',
  });

  assert.equal(res.structuredProfile.age, 64);
  assert.equal(res.structuredProfile.isBPL, true);
  assert.equal(res.structuredProfile.location.state, 'Uttar Pradesh');

  assert.ok(
    res.evaluatedSchemes.some((s) => /vridhavastha|old age pension/i.test(s.name)),
    'Expected UP Vridhavastha / Old Age Pension for 64yo BPL senior'
  );
  assert.ok(
    res.evaluatedSchemes.some((s) => /ayushman|pm-jay|pmjay/i.test(s.name)),
    'Expected Ayushman Bharat PM-JAY for BPL senior'
  );
  assert.match(res.answer, /Vridhavastha|Old Age Pension/i);
  assert.match(res.answer, /Ayushman/i);
});

test('MSME / shopkeeper loan recommendations include explicit commercial repayment disclaimer', async () => {
  const res = await handleCivixChatQuery({
    query: 'I run a small kirana shop in Uttar Pradesh and need a 50 thousand loan',
    lang: 'en',
  });

  assert.ok(res.evaluatedSchemes.length > 0);
  const loanSchemes = res.evaluatedSchemes.filter((s) => s.productType === 'loan');
  assert.ok(loanSchemes.length > 0, 'Expected at least one credit/loan scheme such as PM SVANidhi or PMMY');
  for (const loan of loanSchemes) {
    assert.ok(loan.financialDisclaimer, `Loan scheme ${loan.name} must carry a financialDisclaimer`);
    assert.match(loan.financialDisclaimer, /repay|repaid|credit|loan/i);
  }
  assert.match(res.answer, /credit facilit|repayment|repaid/i);
});

test('Statutory boundaries exclude age 17 from Old Age Pension and Maharashtra residents from UP state schemes', async () => {
  const underageRes = await handleCivixChatQuery({
    query: 'I am 17 years old in Uttar Pradesh with a BPL card looking for old age pension',
    lang: 'en',
  });

  assert.equal(underageRes.structuredProfile.age, 17);
  assert.ok(
    !underageRes.evaluatedSchemes.some((s) => /vridhavastha|old age pension|ignoaps/i.test(s.name)),
    'Age 17 applicant must be excluded from positive Old Age Pension recommendations'
  );
  assert.ok(
    underageRes.excludedSchemes?.some(
      (s) => /vridhavastha|old age pension|ignoaps/i.test(s.name) && s.status === 'CONDITION_NOT_MET'
    ),
    'Age 17 applicant should have Old Age Pension listed under excludedSchemes as CONDITION_NOT_MET'
  );

  const maharashtraStudentRes = await handleCivixChatQuery({
    query: 'I am a BTech student aged 20 in Maharashtra with annual family income of 1.5 lakh',
    lang: 'en',
  });

  assert.equal(maharashtraStudentRes.structuredProfile.location.state, 'Maharashtra');
  assert.ok(
    !maharashtraStudentRes.evaluatedSchemes.some(
      (s) => s.jurisdiction === 'Uttar Pradesh' || /uttar pradesh|swami vivekananda/i.test(s.name)
    ),
    'Maharashtra resident must be excluded from Uttar Pradesh state-only student schemes'
  );

  const maharashtraPensionRes = await handleCivixChatQuery({
    query: 'I am 64 years old in Maharashtra with a BPL card looking for old age pension',
    lang: 'en',
  });

  assert.equal(maharashtraPensionRes.structuredProfile.location.state, 'Maharashtra');
  assert.ok(
    !maharashtraPensionRes.evaluatedSchemes.some(
      (s) => s.jurisdiction === 'Uttar Pradesh' || /uttar pradesh vridhavastha/i.test(s.name)
    ),
    'Maharashtra resident must be excluded from UP Vridhavastha Pension Yojana'
  );
});

test('Adversarial inputs (empty query, XSS-like string, malformed JSON) are handled safely without throwing', async () => {
  const emptyRes = await handleCivixChatQuery({ query: '' });
  assert.equal(typeof emptyRes.answer, 'string');
  assert.ok(emptyRes.answer.length > 0);
  assert.equal(emptyRes.evaluatedSchemes.length, 0);

  const whitespaceRes = await handleCivixChatQuery({ query: '   \n\t  ' });
  assert.equal(whitespaceRes.evaluatedSchemes.length, 0);

  const xssPayload = '<script>alert("xss")</script><img src=x onerror=alert(1)>';
  const xssRes = await handleCivixChatQuery({ query: xssPayload, lang: 'en' });
  assert.equal(typeof xssRes.answer, 'string');
  assert.ok(xssRes.answer.length > 0);
  assert.ok(!xssRes.answer.includes('<script>'));
  assert.ok(!xssRes.answer.includes('onerror='));

  const sqlChaosRes = await handleCivixChatQuery({
    query: "'; DROP TABLE schemes; -- \u0000 " + 'x'.repeat(2000),
    lang: 'en',
  });
  assert.equal(typeof sqlChaosRes.answer, 'string');
  assert.ok(Array.isArray(sqlChaosRes.evaluatedSchemes));

  const emptyPost = await POST(makeJsonPostRequest({ query: '' }));
  assert.equal(emptyPost.status, 200);
  const emptyPostBody = (await emptyPost.json()) as CivixChatOutput;
  assert.equal(emptyPostBody.evaluatedSchemes.length, 0);

  const xssPost = await POST(makeJsonPostRequest({ query: xssPayload, lang: 'en' }));
  assert.equal(xssPost.status, 200);
  const xssPostBody = (await xssPost.json()) as CivixChatOutput;
  assert.ok(!xssPostBody.answer.includes('<script>'));

  const malformedPost = await POST(makeRawPostRequest('{not-valid-json'));
  assert.equal(malformedPost.status, 500);
  const malformedBody = (await malformedPost.json()) as { answer: string; evaluatedSchemes: unknown[] };
  assert.equal(typeof malformedBody.answer, 'string');
  assert.ok(malformedBody.answer.length > 0);
  assert.deepEqual(malformedBody.evaluatedSchemes, []);
});
