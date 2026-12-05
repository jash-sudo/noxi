import { NextResponse } from 'next/server';
import { registerSchema } from '@blockstead/api';
import { hash } from 'bcryptjs';
import { prisma } from '@blockstead/database';
import { badRequest, rateLimit, sameOrigin } from '@/lib/http';

export async function POST(request: Request) {
  if (!sameOrigin(request)) return badRequest('Invalid request origin.', 403);
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  if (!rateLimit(`register:${ip}`, 5, 60_000))
    return badRequest('Too many attempts. Try again shortly.', 429);
  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return badRequest(parsed.error.issues[0]?.message ?? 'Invalid registration details.');
  const { username, email, password } = parsed.data;
  const exists = await prisma.user.findFirst({
    where: {
      OR: [{ username: { equals: username, mode: 'insensitive' } }, { email: email.toLowerCase() }],
    },
    select: { id: true },
  });
  if (exists) return badRequest('That username or email is already in use.', 409);
  const user = await prisma.user.create({
    data: {
      username,
      email: email.toLowerCase(),
      passwordHash: await hash(password, 12),
      coins: 100,
    },
  });
  await prisma.transaction.create({
    data: { userId: user.id, amount: 100, type: 'ADMIN_ADJUSTMENT', description: 'Welcome coins' },
  });
  const badge = await prisma.badge.upsert({
    where: { name: 'First Steps' },
    create: { name: 'First Steps', description: 'Joined the Noxi community.', icon: '✦' },
    update: {},
  });
  await prisma.userBadge.create({ data: { userId: user.id, badgeId: badge.id } });
  return NextResponse.json({ id: user.id, username: user.username }, { status: 201 });
}
