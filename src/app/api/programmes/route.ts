import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BACKEND_URL = process.env.CIVIX_API_URL || process.env.BACKEND_URL || process.env.ML_API_URL || 'http://127.0.0.1:8000';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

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
        details: err?.message,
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
