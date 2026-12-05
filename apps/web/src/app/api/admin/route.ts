import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@blockstead/database';
import { badRequest, requireUser, sameOrigin } from '@/lib/http';
async function staff() {
  const id = await requireUser();
  if (!id) return null;
  const u = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  return u && ['ADMIN', 'MODERATOR'].includes(u.role) ? id : null;
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return badRequest('Invalid origin.', 403);
  const staffId = await staff();
  if (!staffId) return badRequest('Staff access required.', 403);
  const data = z
    .discriminatedUnion('action', [
      z.object({
        action: z.literal('ban'),
        username: z.string(),
        reason: z.string().max(300).default('Site moderation'),
      }),
      z.object({ action: z.literal('unban'), username: z.string() }),
      z.object({
        action: z.literal('resolve'),
        reportId: z.string(),
        status: z.enum(['REVIEWING', 'RESOLVED', 'DISMISSED']),
      }),
      z.object({
        action: z.literal('setting'),
        key: z.string().regex(/^[a-z0-9._-]{2,80}$/),
        value: z.string().max(2000),
      }),
      z.object({ action: z.literal('delete-game'), gameId: z.string() }),
      z.object({ action: z.literal('delete-item'), itemId: z.string() }),
    ])
    .safeParse(await req.json().catch(() => null));
  if (!data.success) return badRequest('Invalid moderation request.');
  if (data.data.action === 'setting') {
    await prisma.siteSetting.upsert({
      where: { key: data.data.key },
      create: { key: data.data.key, value: data.data.value },
      update: { value: data.data.value },
    });
    return NextResponse.json({ success: true });
  }
  if (data.data.action === 'resolve') {
    await prisma.report.update({
      where: { id: data.data.reportId },
      data: { status: data.data.status },
    });
    return NextResponse.json({ success: true });
  }
  if (data.data.action === 'delete-game') {
    await prisma.game.delete({ where: { id: data.data.gameId } });
    return NextResponse.json({ success: true });
  }
  if (data.data.action === 'delete-item') {
    await prisma.item.update({ where: { id: data.data.itemId }, data: { available: false } });
    return NextResponse.json({ success: true });
  }
  const user = await prisma.user.findUnique({ where: { username: data.data.username } });
  if (!user) return badRequest('User not found.', 404);
  if (user.id === staffId) return badRequest('You cannot moderate your own account.', 400);
  await prisma.user.update({
    where: { id: user.id },
    data:
      data.data.action === 'ban'
        ? { bannedAt: new Date(), banReason: data.data.reason }
        : { bannedAt: null, banReason: null },
  });
  return NextResponse.json({ success: true });
}
