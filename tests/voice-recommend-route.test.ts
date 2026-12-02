import test from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../src/app/api/voice-recommend/route';

let requestCounter = 1;

function requestFor(payload: unknown): Request {
  return new Request('http://localhost:3000/api/voice-recommend', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': `203.0.113.${requestCounter++}`,
    },
    body: JSON.stringify(payload),
  });
}

test('voice recommendation route rejects unconfirmed or unprovenanced profiles', async () => {
  const unconfirmed = await POST(
    requestFor({
      profile: { age: 31, state: 'Uttar Pradesh' },
      profile_confirmed: false,
      input_route: 'wispr_flow',
      input_route_declared_by_citizen: true,
    })
  );
  assert.equal(unconfirmed.status, 400);

  const unknownRoute = await POST(
    requestFor({
      profile: { age: 31 },
      profile_confirmed: true,
      input_route: 'wispr_flow_verified',
      input_route_declared_by_citizen: true,
    })
  );
  assert.equal(unknownRoute.status, 400);
});

test('voice recommendation route forwards only confirmed, citizen-declared provenance', async () => {
  const originalFetch = globalThis.fetch;
  let forwardedUrl = '';
  let forwardedBody: Record<string, unknown> | undefined;

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    forwardedUrl = String(input);
    forwardedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return Response.json({ session_id: 'voice-session-1', ranked_schemes: [{ scheme_id: 'pm-kisan' }] });
  }) as typeof fetch;

  try {
    const response = await POST(
      requestFor({
        profile: { age: 31, state: 'Uttar Pradesh', occupation: 'farmer' },
        profile_confirmed: true,
        input_route: 'wispr_flow',
        input_route_declared_by_citizen: true,
        top_k: 8,
      })
    );

    assert.equal(response.status, 200);
    assert.match(forwardedUrl, /\/v1\/recommendations$/);
    assert.deepEqual(forwardedBody, {
      profile: { age: 31, state: 'Uttar Pradesh', occupation: 'farmer' },
      top_k: 8,
      source: 'VOICE_CONFIRMED',
      input_route: 'wispr_flow',
      input_route_declared_by_citizen: true,
      profile_confirmed: true,
    });
    assert.deepEqual(await response.json(), {
      session_id: 'voice-session-1',
      ranked_schemes: [{ scheme_id: 'pm-kisan' }],
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
