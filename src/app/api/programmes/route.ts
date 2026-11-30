import { NextResponse } from 'next/server';
import { getProgrammes } from '@/lib/db';
import { enforceRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BACKEND_URL = process.env.CIVIX_API_URL || process.env.BACKEND_URL || process.env.ML_API_URL || 'http://127.0.0.1:8000';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, { bucket: 'programmes', limit: 60, windowMs: 60_000 });
  if (limited) return limited;

  const { searchParams } = new URL(request.url);

  // 1. Direct Edge / Local Database Query (Sub-20ms)
  try {
    const dbResult = await getProgrammes({
      q: searchParams.get('q') || searchParams.get('search') || undefined,
      jurisdiction: searchParams.get('jurisdiction') || undefined,
      state: searchParams.get('state') || undefined,
      ut: searchParams.get('ut') || undefined,
      ministry: searchParams.get('ministry') || undefined,
      department: searchParams.get('department') || undefined,
      category: searchParams.get('category') || undefined,
      programme_type: searchParams.get('programme_type') || undefined,
      applicability: searchParams.get('applicability') || searchParams.get('citizenStatus') || undefined,
      eligibility_status: searchParams.get('eligibility_status') || undefined,
      benefit_type: searchParams.get('benefit_type') || undefined,
      source: searchParams.get('source') || undefined,
      sort: searchParams.get('sort') || undefined,
      page: searchParams.get('page') || undefined,
      pageSize: searchParams.get('page_size') || searchParams.get('pageSize') || undefined,
    });

    if (dbResult) {
      return NextResponse.json(dbResult);
    }
  } catch (dbErr) {
    console.warn('[api/programmes] Direct DB query failed, falling back to upstream:', dbErr);
  }

  // 2. Upstream Backend Fallback
  try {
    const upstreamUrl = `${BACKEND_URL}/v1/programmes?${searchParams.toString()}`;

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
        items: [],
        total: 0,
        page: 1,
        page_size: 24,
        total_pages: 0,
        has_next: false,
        has_previous: false,
        facets: {},
        programme_type_counts: {},
      },
      { status: resp.status }
    );
  } catch (err: any) {
    console.error('Error fetching programmes from backend:', err);
    return NextResponse.json(
      {
        error: 'Backend service currently unavailable',
        items: [],
        total: 0,
        page: 1,
        page_size: 24,
        total_pages: 0,
        has_next: false,
        has_previous: false,
        facets: {},
        programme_type_counts: {},
      },
      { status: 503 }
    );
  }
}
