import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@blockstead/database';
import { badRequest, rateLimit, requireUser, sameOrigin } from '@/lib/http';
export async function POST(req: Request) {
  if (!sameOrigin(req)) return badRequest('Invalid origin.', 403);
  const reporterId = await requireUser();
  if (!reporterId) return badRequest('Sign in to report content.', 401);
  if (!rateLimit(`report:${reporterId}`, 10)) return badRequest('Please slow down.', 429);
  const data = z
    .object({
      reason: z.string().trim().min(8).max(1000),
      gameId: z.string().optional(),
      itemId: z.string().optional(),
      commentId: z.string().optional(),
    })
    .refine((v) => [v.gameId, v.itemId, v.commentId].filter(Boolean).length === 1)
    .safeParse(await req.json().catch(() => null));
  if (!data.success) return badRequest('Select one item and explain your concern.');
  return NextResponse.json(await prisma.report.create({ data: { ...data.data, reporterId } }), {
    status: 201,
  });
}
