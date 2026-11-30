import { NextResponse } from 'next/server';
import { getProgrammeById } from '@/lib/db';
import { enforceRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BACKEND_URL = process.env.CIVIX_API_URL || process.env.BACKEND_URL || process.env.ML_API_URL || 'http://127.0.0.1:8000';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const limited = enforceRateLimit(request, { bucket: 'programmes', limit: 60, windowMs: 60_000 });
  if (limited) return limited;

  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: 'Programme ID is required' }, { status: 400 });
  }

  // 1. Direct Edge / Local Database Query (Sub-20ms)
  try {
    const programme = await getProgrammeById(id);
    if (programme) {
      return NextResponse.json(programme);
    }
  } catch (dbErr) {
    console.warn(`[api/programmes/${id}] Direct DB query failed, falling back to upstream:`, dbErr);
  }

  // 2. Upstream Backend Fallback
  try {
    const upstreamUrl = `${BACKEND_URL}/v1/programmes/${encodeURIComponent(id)}`;

    const resp = await fetch(upstreamUrl, {
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/json' },
    });

    if (resp.ok) {
      const data = await resp.json();
      return NextResponse.json(data);
    }

    if (resp.status === 404) {
      return NextResponse.json({ error: 'Programme not found' }, { status: 404 });
    }

    const errorData = await resp.json().catch(() => null);
    return NextResponse.json(
      errorData || { error: 'Failed to retrieve programme' },
      { status: resp.status }
    );
  } catch (err: any) {
    console.error(`Error fetching programme detail (${id}) from backend:`, err);
    return NextResponse.json(
      { error: 'Programme not found or service unavailable' },
      { status: 404 }
    );
  }
}
