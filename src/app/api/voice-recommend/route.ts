import { NextResponse } from 'next/server';
import { enforceRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BACKEND_URL =
  process.env.CIVIX_API_URL ||
  process.env.BACKEND_URL ||
  process.env.ML_API_URL ||
  'http://127.0.0.1:8000';

const ACCEPTED_INPUT_ROUTES = ['wispr_flow', 'browser_mic', 'keyboard'] as const;

type DeclaredInputRoute = (typeof ACCEPTED_INPUT_ROUTES)[number];

interface VoiceRecommendationRequest {
  profile: Record<string, unknown>;
  profile_confirmed: true;
  input_route: DeclaredInputRoute;
  input_route_declared_by_citizen: true;
  programme_kind?: string;
  top_k?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDeclaredInputRoute(value: unknown): value is DeclaredInputRoute {
  return typeof value === 'string' && (ACCEPTED_INPUT_ROUTES as readonly string[]).includes(value);
}

function validatePayload(value: unknown): VoiceRecommendationRequest | null {
  if (!isRecord(value) || !isRecord(value.profile) || Object.keys(value.profile).length === 0) {
    return null;
  }

  if (
    value.profile_confirmed !== true ||
    value.input_route_declared_by_citizen !== true ||
    !isDeclaredInputRoute(value.input_route)
  ) {
    return null;
  }

  const topK = typeof value.top_k === 'number' && Number.isInteger(value.top_k)
    ? Math.min(Math.max(value.top_k, 1), 50)
    : 30;

  return {
    profile: value.profile,
    profile_confirmed: true,
    input_route: value.input_route,
    input_route_declared_by_citizen: true,
    programme_kind: typeof value.programme_kind === 'string' ? value.programme_kind : undefined,
    top_k: topK,
  };
}

/**
 * Sends only citizen-confirmed text facts to the statutory recommendation API.
 * `input_route` is provenance declared by the citizen; it is never a claim that
 * Wispr Flow was detected, connected, or independently verified.
 */
export async function POST(request: Request) {
  const limited = enforceRateLimit(request, { bucket: 'voice-recommend', limit: 10, windowMs: 60_000 });
  if (limited) return limited;

  let parsedBody: unknown;
  try {
    parsedBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'A valid JSON request body is required.' }, { status: 400 });
  }

  const payload = validatePayload(parsedBody);
  if (!payload) {
    return NextResponse.json(
      {
        error:
          'A confirmed profile, accepted input route, and citizen-declared provenance are required before recommendations can be calculated.',
      },
      { status: 400 }
    );
  }

  try {
    const backendResponse = await fetch(`${BACKEND_URL}/v1/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile: payload.profile,
        programme_kind: payload.programme_kind,
        top_k: payload.top_k,
        source: 'VOICE_CONFIRMED',
        input_route: payload.input_route,
        input_route_declared_by_citizen: true,
        profile_confirmed: true,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8_000),
    });

    const contentType = backendResponse.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return NextResponse.json(await backendResponse.json(), { status: backendResponse.status });
    }

    return new NextResponse(await backendResponse.text(), {
      status: backendResponse.status,
      headers: { 'Content-Type': contentType || 'text/plain; charset=utf-8' },
    });
  } catch (error) {
    console.error('[/api/voice-recommend] Backend unavailable:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'The recommendation service is temporarily unavailable. Please try again shortly.',
        schemeDetails: [],
        ranked_schemes: [],
      },
      { status: 503 }
    );
  }
}
