import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@blockstead/database';
import { badRequest, rateLimit, requireUser, sameOrigin } from '@/lib/http';
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!sameOrigin(request)) return badRequest('Invalid request origin.', 403);
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in to comment.', 401);
  if (!rateLimit(`comment:${userId}`, 12)) return badRequest('Please slow down.', 429);
  const body = z
    .object({ body: z.string().trim().min(2).max(1000) })
    .safeParse(await request.json().catch(() => null));
  if (!body.success) return badRequest('Comments must be 2–1000 characters.');
  const { slug } = await params;
  const game = await prisma.game.findUnique({ where: { slug }, select: { id: true } });
  if (!game) return badRequest('Game not found.', 404);
  const comment = await prisma.comment.create({
    data: { body: body.data.body, userId, gameId: game.id },
    include: { user: { select: { username: true, avatarUrl: true } } },
  });
  return NextResponse.json(comment, { status: 201 });
}
