import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@blockstead/database';
import { badRequest, rateLimit, requireUser, sameOrigin } from '@/lib/http';
export async function GET() {
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in first.', 401);
  const friends = await prisma.friendship.findMany({
    where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
    include: {
      requester: { select: { id: true, username: true, avatarUrl: true } },
      addressee: { select: { id: true, username: true, avatarUrl: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(friends);
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return badRequest('Invalid request origin.', 403);
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in first.', 401);
  if (!rateLimit(`friend:${userId}`, 20)) return badRequest('Please slow down.', 429);
  const data = z
    .object({
      username: z.string().min(3).max(24),
      action: z.enum(['request', 'accept', 'remove']),
    })
    .safeParse(await request.json().catch(() => null));
  if (!data.success) return badRequest('Invalid friend action.');
  const target = await prisma.user.findUnique({
    where: { username: data.data.username },
    select: { id: true, username: true },
  });
  if (!target || target.id === userId) return badRequest('User not found.');
  if (data.data.action === 'request') {
    const exists = await prisma.friendship.findFirst({
      where: {
        OR: [
          { requesterId: userId, addresseeId: target.id },
          { requesterId: target.id, addresseeId: userId },
        ],
      },
    });
    if (exists) return badRequest('A friendship already exists.', 409);
    const requestRow = await prisma.friendship.create({
      data: { requesterId: userId, addresseeId: target.id },
    });
    await prisma.notification.create({
      data: {
        userId: target.id,
        type: 'FRIEND_REQUEST',
        title: 'New friend request',
        body: `${(await prisma.user.findUnique({ where: { id: userId }, select: { username: true } }))?.username} sent you a friend request.`,
        href: '/friends',
      },
    });
    return NextResponse.json(requestRow, { status: 201 });
  }
  const row = await prisma.friendship.findFirst({
    where: {
      OR: [
        { requesterId: userId, addresseeId: target.id },
        { requesterId: target.id, addresseeId: userId },
      ],
    },
  });
  if (!row) return badRequest('Friend request not found.', 404);
  if (data.data.action === 'remove') {
    await prisma.friendship.delete({ where: { id: row.id } });
    return NextResponse.json({ success: true });
  }
  if (row.addresseeId !== userId) return badRequest('Only the recipient can accept.', 403);
  if (row.status === 'ACCEPTED') return badRequest('You are already friends.', 409);
  const accepted = await prisma.friendship.update({
    where: { id: row.id },
    data: { status: 'ACCEPTED' },
  });
  await prisma.notification.create({
    data: {
      userId: target.id,
      type: 'FRIEND_ACCEPTED',
      title: 'Friend request accepted',
      body: `${(await prisma.user.findUnique({ where: { id: userId }, select: { username: true } }))?.username} accepted your friend request.`,
      href: '/friends',
    },
  });
  const badge = await prisma.badge.findUnique({ where: { name: 'Good Neighbor' } });
  if (badge)
    await prisma.userBadge.createMany({
      data: [
        { userId, badgeId: badge.id },
        { userId: target.id, badgeId: badge.id },
      ],
      skipDuplicates: true,
    });
  return NextResponse.json(accepted);
}
