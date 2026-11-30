import { NextResponse } from 'next/server';
import { getFilterOptions } from '@/lib/db';
import { enforceRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BACKEND_URL = process.env.CIVIX_API_URL || process.env.BACKEND_URL || process.env.ML_API_URL || 'http://127.0.0.1:8000';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, { bucket: 'programmes', limit: 60, windowMs: 60_000 });
  if (limited) return limited;

  // 1. Direct Edge / Local Database Query (Sub-20ms)
  try {
    const filterOptions = await getFilterOptions();
    if (filterOptions) {
      return NextResponse.json(filterOptions);
    }
  } catch (dbErr) {
    console.warn('[api/programmes/filters] Direct DB query failed, falling back to upstream:', dbErr);
  }

  // 2. Upstream Backend Fallback
  try {
    const upstreamUrl = `${BACKEND_URL}/v1/programmes/filters`;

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
        total_programmes: 0,
        certified_recommendation_pool: 0,
        categories: {},
        states_and_uts: {},
        jurisdictions: {},
        ministries: {},
        programme_types: {},
        applicabilities: {},
        eligibility_statuses: {},
      },
      { status: resp.status }
    );
  } catch (err: any) {
    console.error('Error fetching filters from backend:', err);
    return NextResponse.json(
      {
        error: 'Backend service currently unavailable',
        total_programmes: 0,
        certified_recommendation_pool: 0,
        categories: {},
        states_and_uts: {},
        jurisdictions: {},
        ministries: {},
        programme_types: {},
        applicabilities: {},
        eligibility_statuses: {},
      },
      { status: 503 }
    );
  }
}
