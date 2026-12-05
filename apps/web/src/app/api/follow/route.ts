import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@blockstead/database';
import { badRequest, rateLimit, requireUser, sameOrigin } from '@/lib/http';
export async function POST(req: Request) {
  if (!sameOrigin(req)) return badRequest('Invalid origin.', 403);
  const followerId = await requireUser();
  if (!followerId) return badRequest('Sign in first.', 401);
  if (!rateLimit(`follow:${followerId}`, 30)) return badRequest('Please slow down.', 429);
  const parsed = z
    .object({ username: z.string().min(3).max(24) })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest('Username is required.');
  const target = await prisma.user.findUnique({
    where: { username: parsed.data.username },
    select: { id: true },
  });
  if (!target || target.id === followerId) return badRequest('User not found.');
  const where = { followerId_followingId: { followerId, followingId: target.id } };
  const existing = await prisma.follow.findUnique({ where });
  if (existing) {
    await prisma.follow.delete({ where });
    return NextResponse.json({ following: false });
  }
  await prisma.follow.create({ data: { followerId, followingId: target.id } });
  await prisma.notification.create({
    data: {
      userId: target.id,
      type: 'SYSTEM',
      title: 'New follower',
      body: 'Someone started following you.',
    },
  });
  return NextResponse.json({ following: true });
}
