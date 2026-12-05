import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@blockstead/database';
import { badRequest, rateLimit, requireUser, sameOrigin } from '@/lib/http';
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return badRequest('Invalid origin.', 403);
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in first.', 401);
  if (!rateLimit(`group:${userId}`, 30)) return badRequest('Please slow down.', 429);
  const { id } = await params;
  const data = z
    .object({
      action: z.enum(['join', 'post', 'role']),
      body: z.string().trim().min(1).max(1000).optional(),
      username: z.string().optional(),
      role: z.enum(['MEMBER', 'MODERATOR']).optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!data.success) return badRequest('Invalid group action.');
  if (data.data.action === 'join') {
    await prisma.groupMember.upsert({
      where: { groupId_userId: { groupId: id, userId } },
      create: { groupId: id, userId },
      update: {},
    });
    return NextResponse.json({ success: true });
  }
  const member = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId: id, userId } },
  });
  if (!member) return badRequest('Join the group first.', 403);
  if (data.data.action === 'role') {
    if (member.role !== 'OWNER') return badRequest('Only group owners can change roles.', 403);
    if (!data.data.username || !data.data.role) return badRequest('Choose a member and role.');
    const target = await prisma.user.findUnique({
      where: { username: data.data.username },
      select: { id: true },
    });
    if (!target) return badRequest('Member not found.', 404);
    const updated = await prisma.groupMember.updateMany({
      where: { groupId: id, userId: target.id, role: { not: 'OWNER' } },
      data: { role: data.data.role },
    });
    if (updated.count !== 1) return badRequest('That member cannot be changed.');
    return NextResponse.json({ success: true });
  }
  if (!data.data.body) return badRequest('Post text is required.');
  return NextResponse.json(
    await prisma.groupPost.create({
      data: { groupId: id, authorId: userId, body: data.data.body },
    }),
    { status: 201 },
  );
}
