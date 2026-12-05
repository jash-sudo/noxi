import { NextResponse } from 'next/server';
import { prisma } from '@blockstead/database';
import { badRequest, requireUser, sameOrigin } from '@/lib/http';
export async function POST(request: Request) {
  if (!sameOrigin(request)) return badRequest('Invalid request origin.', 403);
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in first.', 401);
  const amount = Math.max(1, Math.min(100, Number(process.env.DAILY_REWARD_COINS) || 25));
  try {
    await prisma.$transaction(async (tx) => {
      const now = new Date();
      const eligible = await tx.user.updateMany({
        where: {
          id: userId,
          OR: [
            { lastDailyReward: null },
            { lastDailyReward: { lt: new Date(now.getTime() - 86_400_000) } },
          ],
        },
        data: { coins: { increment: amount }, lastDailyReward: now },
      });
      if (eligible.count !== 1) throw new Error('CLAIMED');
      await tx.transaction.create({
        data: { userId, amount, type: 'DAILY_REWARD', description: 'Daily login reward' },
      });
    });
    return NextResponse.json({ success: true, amount });
  } catch {
    return badRequest('Your daily reward has already been claimed.', 409);
  }
}
