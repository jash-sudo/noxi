import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@blockstead/database';
import { badRequest, rateLimit, requireUser, sameOrigin } from '@/lib/http';
export async function GET() {
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in first.', 401);
  const messages = await prisma.message.findMany({
    where: { OR: [{ recipientId: userId }, { senderId: userId }] },
    include: { sender: { select: { username: true } }, recipient: { select: { username: true } } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  await prisma.message.updateMany({
    where: { recipientId: userId, readAt: null },
    data: { readAt: new Date() },
  });
  return NextResponse.json(messages);
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return badRequest('Invalid request origin.', 403);
  const senderId = await requireUser();
  if (!senderId) return badRequest('Sign in first.', 401);
  if (!rateLimit(`message:${senderId}`, 20)) return badRequest('Please slow down.', 429);
  const parsed = z
    .object({ username: z.string().min(3).max(24), body: z.string().trim().min(1).max(2000) })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('A message and username are required.');
  const to = await prisma.user.findUnique({
    where: { username: parsed.data.username },
    select: { id: true },
  });
  if (!to) return badRequest('User not found.', 404);
  if (to.id === senderId) return badRequest('You cannot message yourself.');
  const message = await prisma.message.create({
    data: { senderId, recipientId: to.id, body: parsed.data.body },
  });
  await prisma.notification.create({
    data: {
      userId: to.id,
      type: 'MESSAGE',
      title: 'New message',
      body: 'You received a new message.',
      href: '/messages',
    },
  });
  return NextResponse.json(message, { status: 201 });
}
