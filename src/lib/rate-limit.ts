import { NextResponse } from 'next/server';

/**
 * Lightweight in-memory sliding-window limiter.
 * Best-effort per server instance; put a shared store (Redis) in front for multi-instance deployments.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_TRACKED_CLIENTS = 10_000;

function resolveClientKey(request: Request, bucket: string): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || request.headers.get('x-real-ip')?.trim() || 'unknown';
  return `${bucket}:${ip}`;
}

function pruneExpired(now: number) {
  for (const [key, value] of buckets) {
    if (value.resetAt <= now) buckets.delete(key);
  }
}

export interface RateLimitOptions {
  bucket: string;
  limit?: number;
  windowMs?: number;
}

export function enforceRateLimit(request: Request, options: RateLimitOptions): NextResponse | null {
  const { bucket, limit = 30, windowMs = 60_000 } = options;
  const now = Date.now();
  const key = resolveClientKey(request, bucket);
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    if (buckets.size >= MAX_TRACKED_CLIENTS) {
      pruneExpired(now);
      if (buckets.size >= MAX_TRACKED_CLIENTS) buckets.clear();
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  current.count += 1;
  if (current.count <= limit) return null;

  const retryAfter = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
  return NextResponse.json(
    { error: 'Too many requests. Please wait a moment and try again.' },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } }
  );
}