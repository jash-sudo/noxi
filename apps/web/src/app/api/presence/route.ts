import { NextResponse } from 'next/server';
import { prisma } from '@blockstead/database';
import { rateLimit, requireUser, sameOrigin } from '@/lib/http';

export const dynamic = 'force-dynamic';

const ONLINE_WINDOW_MS = 60_000;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Invalid origin.' }, { status: 403 });
  const userId = await requireUser();
  if (!userId) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!rateLimit(`presence:heartbeat:${userId}`, 3, 25_000))
    return NextResponse.json({ error: 'Try again shortly.' }, { status: 429 });

  await prisma.user.update({ where: { id: userId }, data: { lastSeenAt: new Date() } });
  return NextResponse.json({ ok: true });
}

export async function GET() {
  const userId = await requireUser();
  if (!userId) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!rateLimit(`presence:read:${userId}`, 20, 60_000))
    return NextResponse.json({ error: 'Try again shortly.' }, { status: 429 });

  const friendships = await prisma.friendship.findMany({
    where: { status: 'ACCEPTED', OR: [{ requesterId: userId }, { addresseeId: userId }] },
    select: { requesterId: true, addresseeId: true },
  });
  const friendIds = friendships.map((friendship) =>
    friendship.requesterId === userId ? friendship.addresseeId : friendship.requesterId,
  );
  if (!friendIds.length) return NextResponse.json({ onlineIds: [] as string[] });

  const online = await prisma.user.findMany({
    where: { id: { in: friendIds }, lastSeenAt: { gte: new Date(Date.now() - ONLINE_WINDOW_MS) } },
    select: { id: true },
  });
  return NextResponse.json({ onlineIds: online.map((user) => user.id) });
}
