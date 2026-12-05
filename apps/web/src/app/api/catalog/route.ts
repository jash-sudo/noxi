import { NextResponse } from 'next/server';
import { prisma } from '@blockstead/database';
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.slice(0, 80);
  const category = searchParams.get('category');
  const items = await prisma.item.findMany({
    where: {
      available: true,
      ...(category && category !== 'All' ? { category } : {}),
      ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}),
    },
    include: {
      creator: { select: { username: true } },
      asset: { select: { url: true } },
      _count: { select: { inventory: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 80,
  });
  return NextResponse.json(items);
}
