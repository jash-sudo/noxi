import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@blockstead/database';
import { badRequest, requireUser, sameOrigin } from '@/lib/http';
export async function GET() {
  return NextResponse.json(
    await prisma.group.findMany({
      include: { _count: { select: { members: true, wall: true } } },
      orderBy: { createdAt: 'desc' },
      take: 80,
    }),
  );
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return badRequest('Invalid origin.', 403);
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in first.', 401);
  const data = z
    .object({
      name: z.string().trim().min(3).max(60),
      description: z.string().trim().min(5).max(1000),
    })
    .safeParse(await req.json().catch(() => null));
  if (!data.success) return badRequest('Enter a group name and description.');
  const group = await prisma.group.create({
    data: { ...data.data, members: { create: { userId, role: 'OWNER' } } },
  });
  return NextResponse.json(group, { status: 201 });
}
