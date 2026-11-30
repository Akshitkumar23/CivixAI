import { NextResponse } from 'next/server';
import { getMinistryBreakdown } from '@/lib/db';
import { enforceRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BACKEND_URL = process.env.CIVIX_API_URL || process.env.BACKEND_URL || process.env.ML_API_URL || 'http://127.0.0.1:8000';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, { bucket: 'programmes', limit: 60, windowMs: 60_000 });
  if (limited) return limited;

  // 1. Direct Edge / Local Database Query (Sub-20ms)
  try {
    const data = await getMinistryBreakdown();
    if (data) {
      return NextResponse.json(data);
    }
  } catch (dbErr) {
    console.warn('[api/programmes/ministry] Direct DB query failed, falling back to upstream:', dbErr);
  }

  // 2. Upstream Backend Fallback
  try {
    const upstreamUrl = `${BACKEND_URL}/v1/programmes/ministry`;

    const resp = await fetch(upstreamUrl, {
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/json' },
    });

    if (resp.ok) {
      const data = await resp.json();
      return NextResponse.json(data);
    }

    const errorData = await resp.json().catch(() => null);
    return NextResponse.json(
      errorData || {
        error: 'Backend service returned an error',
        total_ministries: 0,
        ministries: [],
      },
      { status: resp.status }
    );
  } catch (err: any) {
    console.error('Error fetching ministry data from backend:', err);
    return NextResponse.json(
      {
        error: 'Backend service currently unavailable',
        total_ministries: 0,
        ministries: [],
      },
      { status: 503 }
    );
  }
}
