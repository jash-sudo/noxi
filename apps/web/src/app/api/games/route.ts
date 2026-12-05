import { NextResponse } from 'next/server';
import { gameCreateSchema } from '@blockstead/api';
import { prisma } from '@blockstead/database';
import { badRequest, rateLimit, requireUser, sameOrigin } from '@/lib/http';
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.slice(0, 100);
  const category = searchParams.get('category');
  const sort = searchParams.get('sort');
  const games = await prisma.game.findMany({
    where: {
      published: true,
      ...(category ? { category } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: {
      creator: { select: { username: true } },
      _count: { select: { likes: true, favorites: true } },
    },
    orderBy: sort === 'new' ? { createdAt: 'desc' } : { visits: 'desc' },
    take: 60,
  });
  return NextResponse.json(games);
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return badRequest('Invalid request origin.', 403);
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in to publish a game.', 401);
  if (!rateLimit(`game:${userId}`, 10)) return badRequest('Please slow down.', 429);
  const parsed = gameCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? 'Invalid game.');
  const base =
    parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'world';
  const slug = `${base}-${crypto.randomUUID().slice(0, 6)}`;
  const game = await prisma.game.create({
    data: {
      ...parsed.data,
      thumbnailUrl: parsed.data.thumbnailUrl || null,
      slug,
      creatorId: userId,
    },
  });
  const maker = await prisma.badge.findUnique({ where: { name: 'Maker' } });
  if (maker)
    await prisma.userBadge.createMany({
      data: { userId, badgeId: maker.id },
      skipDuplicates: true,
    });
  return NextResponse.json(game, { status: 201 });
}
