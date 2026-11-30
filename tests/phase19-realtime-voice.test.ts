import { describe, it } from 'node:test';
import assert from 'node:assert';
import { POST as handleRealtimeSession } from '../src/app/api/realtime/session/route';
import { CIVIX_VOICE_INSTRUCTIONS, CIVIX_REALTIME_TOOLS } from '../src/lib/realtime-config';
import { POST as handleRealtimeTools } from '../src/app/api/realtime/tools/route';

describe('Phase 19: CivixAI True Realtime Voice & Deterministic Scheme Intelligence', () => {

  // ── 1. SESSION INITIALIZATION TESTS ──
  it('1. Session endpoint gracefully reports pending status when OPENAI_API_KEY is not set', async () => {
    const originalKey = process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_API_KEY;

    try {
      const response = await handleRealtimeSession(new Request('http://localhost/api/realtime/session', { method: 'POST' }));
      const data = await response.json();

      assert.strictEqual(response.status, 200);
      assert.strictEqual(data.ok, false);
      assert.strictEqual(data.status, 'unavailable');
      assert.strictEqual(data.fallback, 'browser_voice_fallback');
      assert.ok(data.setupGuide);
      assert.ok(Array.isArray(data.tools));
      assert.strictEqual(data.tools.length, 3);
    } finally {
      if (originalKey) process.env.OPENAI_API_KEY = originalKey;
    }
  });

  it('2. Realtime voice instructions strictly mandate zero hallucinations and deterministic tools', () => {
    assert.ok(CIVIX_VOICE_INSTRUCTIONS.includes('Zero fabricated schemes'));
    assert.ok(CIVIX_VOICE_INSTRUCTIONS.includes('evaluate_scheme_eligibility'));
    assert.ok(CIVIX_VOICE_INSTRUCTIONS.includes('loans (which require commercial bank repayment)'));
    assert.ok(CIVIX_VOICE_INSTRUCTIONS.includes('do NOT recommend it as a new scheme'));
  });

  it('3. Realtime tools define rigorous schemas for statutory evaluation, profiles, and scheme details', () => {
    const toolNames = CIVIX_REALTIME_TOOLS.map((t) => t.name);
    assert.deepStrictEqual(toolNames, [
      'evaluate_scheme_eligibility',
      'update_citizen_profile',
      'get_scheme_details',
    ]);

    const evalTool = CIVIX_REALTIME_TOOLS.find((t) => t.name === 'evaluate_scheme_eligibility');
    assert.ok(evalTool?.parameters.properties.district);
    assert.ok(evalTool?.parameters.properties.landSize);
    assert.ok(evalTool?.parameters.properties.existingBenefits);
  });

  // ── 2. REALTIME TOOLS EXECUTION TESTS ──
  it('4. Tool Execution: evaluate_scheme_eligibility accurately asks missing qualifying questions', async () => {
    const req = new Request('http://localhost/api/realtime/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'evaluate_scheme_eligibility',
        arguments: {
          query: 'Main kisan hoon mujhe sarkari madad chahiye',
          occupation: 'farmer',
        },
      }),
    });

    const res = await handleRealtimeTools(req);
    const data = await res.json();

    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.action, 'evaluate_scheme_eligibility');
    assert.strictEqual(data.evaluatedSchemes.length, 0);
    assert.ok(data.missingInfo.some((m: string) => m.includes('भूमि') || m.includes('Land') || m.includes('ज़िला') || m.includes('District')));
  });

  it('5. Tool Execution: evaluate_scheme_eligibility returns verified statutory schemes when facts are complete', async () => {
    const req = new Request('http://localhost/api/realtime/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'evaluate_scheme_eligibility',
        arguments: {
          query: 'I am a small farmer with 2 acres of land in Uttar Pradesh. What agricultural subsidies, equipment grants, and crop insurance schemes can I apply for?',
          state: 'Uttar Pradesh',
          occupation: 'farmer',
          landSize: 0.81,
          hasLand: true,
        },
      }),
    });

    const res = await handleRealtimeTools(req);
    const data = await res.json();

    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.success, true);
    assert.ok(data.evaluatedSchemes.length >= 3);

    const schemeNames = data.evaluatedSchemes.map((s: any) => s.name);
    assert.ok(schemeNames.some((name: string) => name.includes('PM-KISAN') || name.includes('Kisan Samman')));
    assert.ok(schemeNames.some((name: string) => name.includes('Mechanization') || name.includes('SMAM')));
    assert.ok(data.documentChecklist.length > 0);
  });

  it('6. Tool Execution: Non-negotiable Principle #7 excludes already received benefits from new recommendations', async () => {
    const req = new Request('http://localhost/api/realtime/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'evaluate_scheme_eligibility',
        arguments: {
          query: 'Mujhe PM-KISAN pehle se milta hai. Bijnor mein meri 2 acre zameen hai.',
          state: 'Uttar Pradesh',
          district: 'Bijnor',
          occupation: 'farmer',
          landSize: 0.81,
          hasLand: true,
          crop: 'wheat',
          landOwnership: 'self_owned',
          existingBenefits: ['pm_kisan'],
        },
      }),
    });

    const res = await handleRealtimeTools(req);
    const data = await res.json();

    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.success, true);
    assert.ok(data.evaluatedSchemes.length > 0);

    // PM-KISAN must NOT be recommended again
    const pmKisanRec = data.evaluatedSchemes.find((s: any) => s.id === 'dbtbharat_central_schemes_pm_kisan');
    assert.strictEqual(pmKisanRec, undefined);

    // Complementary schemes must be recommended
    const schemeNames = data.evaluatedSchemes.map((s: any) => s.name);
    assert.ok(schemeNames.some((name: string) => name.includes('Fasal Bima') || name.includes('PMFBY') || name.includes('Durghatna') || name.includes('Mechanization')));
  });

  it('7. Tool Execution: get_scheme_details retrieves verified scheme statutory data', async () => {
    const req = new Request('http://localhost/api/realtime/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'get_scheme_details',
        arguments: {
          schemeId: 'dbtbharat_central_schemes_pm_kisan',
        },
      }),
    });

    const res = await handleRealtimeTools(req);
    const data = await res.json();

    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.scheme.id, 'dbtbharat_central_schemes_pm_kisan');
    assert.ok(data.scheme.name.includes('PM-KISAN') || data.scheme.name.includes('Kisan Samman'));
    assert.ok(data.scheme.documents.length > 0);
  });

  it('8. Tool Execution: get_scheme_details never fabricates non-existent schemes', async () => {
    const req = new Request('http://localhost/api/realtime/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'get_scheme_details',
        arguments: {
          schemeId: 'fake_hallucinated_scheme_99999',
        },
      }),
    });

    const res = await handleRealtimeTools(req);
    const data = await res.json();

    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.success, false);
    assert.ok(data.error.includes('not found in verified government schemes'));
  });

  it('9. Tool Execution: update_citizen_profile stores confirmed fields cleanly', async () => {
    const req = new Request('http://localhost/api/realtime/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_citizen_profile',
        arguments: {
          state: 'Uttar Pradesh',
          district: 'Meerut',
          occupation: 'student',
          age: 20,
        },
      }),
    });

    const res = await handleRealtimeTools(req);
    const data = await res.json();

    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.updatedProfile.district, 'Meerut');
    assert.strictEqual(data.updatedProfile.age, 20);
  });

  // ── 3. ADVERSARIAL AND EDGE CASE TESTS ──
  it('10. Adversarial: Malformed request missing action parameter returns 400 error', async () => {
    const req = new Request('http://localhost/api/realtime/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        arguments: { query: 'test' },
      }),
    });

    const res = await handleRealtimeTools(req);
    const data = await res.json();

    assert.strictEqual(res.status, 400);
    assert.ok(data.error.includes('Missing action parameter'));
  });

  it('11. Adversarial: Unknown tool action returns 400 error and fails safely', async () => {
    const req = new Request('http://localhost/api/realtime/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'execute_unauthorized_override_policy',
        arguments: {},
      }),
    });

    const res = await handleRealtimeTools(req);
    const data = await res.json();

    assert.strictEqual(res.status, 400);
    assert.ok(data.error.includes('Unknown tool action'));
  });
});
