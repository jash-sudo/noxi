import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from './auth';

const hits = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, limit = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const current = hits.get(key);
  if (hits.size > 10_000)
    for (const [entry, value] of hits) if (value.resetAt < now) hits.delete(entry);
  if (!current || current.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}
export async function requireUser() {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}
export function badRequest(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
