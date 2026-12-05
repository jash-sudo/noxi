import { NextResponse } from 'next/server';
import { prisma } from '@blockstead/database';
import { badRequest, requireUser, sameOrigin } from '@/lib/http';
type Context = { params: Promise<{ slug: string }> };
export async function GET(_request: Request, { params }: Context) {
  const { slug } = await params;
  const game = await prisma.game.findUnique({
    where: { slug },
    include: {
      creator: { select: { id: true, username: true, createdAt: true } },
      comments: {
        include: { user: { select: { username: true, avatarUrl: true } } },
        orderBy: { createdAt: 'desc' },
        take: 40,
      },
      _count: { select: { likes: true, favorites: true } },
    },
  });
  if (!game || !game.published) return badRequest('Game not found.', 404);
  await prisma.game.update({ where: { id: game.id }, data: { visits: { increment: 1 } } });
  return NextResponse.json(game);
}
export async function POST(request: Request, { params }: Context) {
  if (!sameOrigin(request)) return badRequest('Invalid request origin.', 403);
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in first.', 401);
  const { slug } = await params;
  const payload = (await request.json().catch(() => null)) as { action?: unknown } | null;
  const game = await prisma.game.findUnique({ where: { slug }, select: { id: true } });
  if (!game) return badRequest('Game not found.', 404);
  if (payload?.action === 'like') {
    const existing = await prisma.gameLike.findUnique({
      where: { userId_gameId: { userId, gameId: game.id } },
    });
    if (existing) await prisma.gameLike.delete({ where: { id: existing.id } });
    else await prisma.gameLike.create({ data: { userId, gameId: game.id } });
    return NextResponse.json({ active: !existing });
  }
  if (payload?.action === 'favorite') {
    const existing = await prisma.gameFavorite.findUnique({
      where: { userId_gameId: { userId, gameId: game.id } },
    });
    if (existing) await prisma.gameFavorite.delete({ where: { id: existing.id } });
    else await prisma.gameFavorite.create({ data: { userId, gameId: game.id } });
    return NextResponse.json({ active: !existing });
  }
  return badRequest('Unknown action.');
}
