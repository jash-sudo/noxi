import { NextResponse } from 'next/server';
import { prisma } from '@blockstead/database';
import { badRequest, requireUser, sameOrigin } from '@/lib/http';
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return badRequest('Invalid request origin.', 403);
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in to shop.', 401);
  const { id } = await params;
  try {
    const result = await prisma.$transaction(async (tx) => {
      const item = await tx.item.findUnique({ where: { id } });
      if (!item || !item.available) throw new Error('ITEM');
      if (item.creatorId === userId) throw new Error('OWN');
      const owned = await tx.inventoryItem.findUnique({
        where: { userId_itemId: { userId, itemId: id } },
      });
      if (owned) throw new Error('OWNED');
      const debit = await tx.user.updateMany({
        where: { id: userId, coins: { gte: item.price } },
        data: { coins: { decrement: item.price } },
      });
      if (debit.count !== 1) throw new Error('FUNDS');
      await tx.inventoryItem.create({ data: { userId, itemId: id } });
      await tx.purchase.create({ data: { userId, itemId: id, price: item.price } });
      await tx.transaction.create({
        data: {
          userId,
          amount: -item.price,
          type: 'PURCHASE',
          description: `Purchased ${item.name}`,
        },
      });
      return { success: true };
    });
    return NextResponse.json(result);
  } catch (error) {
    const code = error instanceof Error ? error.message : '';
    return badRequest(
      code === 'FUNDS'
        ? 'You need more coins.'
        : code === 'OWNED'
          ? 'You already own this item.'
          : code === 'OWN'
            ? 'You made this item.'
            : 'Item not found.',
      code === 'ITEM' ? 404 : 400,
    );
  }
}
