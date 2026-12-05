import { NextResponse } from 'next/server';
import { catalogItemCreateSchema } from '@blockstead/api';
import { prisma } from '@blockstead/database';
import { badRequest, rateLimit, requireUser, sameOrigin } from '@/lib/http';
export async function POST(req: Request) {
  if (!sameOrigin(req)) return badRequest('Invalid origin.', 403);
  const creatorId = await requireUser();
  if (!creatorId) return badRequest('Sign in to publish items.', 401);
  if (!rateLimit(`item:${creatorId}`, 10)) return badRequest('Please slow down.', 429);
  const data = catalogItemCreateSchema.safeParse(await req.json().catch(() => null));
  if (!data.success) return badRequest('Check the item details.');
  if (data.data.assetId) {
    const asset = await prisma.asset.findFirst({ where: { id: data.data.assetId, creatorId } });
    if (!asset) return badRequest('That uploaded image is not yours.', 403);
  }
  const item = await prisma.item.create({ data: { ...data.data, creatorId } });
  return NextResponse.json(item, { status: 201 });
}
