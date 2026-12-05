import { NextResponse } from 'next/server';
import { prisma } from '@blockstead/database';
import { badRequest, requireUser } from '@/lib/http';
export async function GET() {
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in first.', 401);
  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return NextResponse.json(notifications);
}
