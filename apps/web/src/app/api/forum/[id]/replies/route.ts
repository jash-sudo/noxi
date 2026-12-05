import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@blockstead/database';
import { badRequest, rateLimit, requireUser, sameOrigin } from '@/lib/http';
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return badRequest('Invalid origin.', 403);
  const authorId = await requireUser();
  if (!authorId) return badRequest('Sign in first.', 401);
  if (!rateLimit(`forum:${authorId}`, 15)) return badRequest('Please slow down.', 429);
  const { id: threadId } = await params;
  const data = z
    .object({ body: z.string().trim().min(2).max(2000) })
    .safeParse(await req.json().catch(() => null));
  if (!data.success) return badRequest('Replies must be 2–2000 characters.');
  const exists = await prisma.forumThread.findUnique({
    where: { id: threadId },
    select: { id: true },
  });
  if (!exists) return badRequest('Thread not found.', 404);
  return NextResponse.json(
    await prisma.forumReply.create({
      data: { threadId, authorId, body: data.data.body },
      include: { author: { select: { username: true } } },
    }),
    { status: 201 },
  );
}
