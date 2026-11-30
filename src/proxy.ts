import { NextResponse, type NextRequest } from 'next/server';

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

export function proxy(request: NextRequest) {
  const configuredToken = process.env.CIVIX_ADMIN_TOKEN?.trim();

  if (!configuredToken) {
    return NextResponse.json(
      { error: 'Admin governance is not configured on this deployment.' },
      { status: 503 }
    );
  }

  const authorization = request.headers.get('authorization');
  const provided =
    request.headers.get('x-admin-token')?.trim() ||
    (authorization?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() ?? '');

  if (!provided || !timingSafeEqual(provided, configuredToken)) {
    return NextResponse.json({ error: 'Admin authorization required.' }, { status: 401 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/v1/admin', '/v1/admin/:path*'],
};