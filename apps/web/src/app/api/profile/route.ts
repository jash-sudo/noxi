import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@blockstead/database';
import { Prisma } from '@prisma/client';
import { badRequest, requireUser, sameOrigin } from '@/lib/http';
export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return badRequest('Invalid request origin.', 403);
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in first.', 401);
  const parsed = z
    .object({
      bio: z.string().trim().max(500).optional(),
      avatarUrl: z.string().url().max(500).optional().or(z.literal('')),
      shirt: z.string().max(64).optional(),
      pants: z.string().max(64).optional(),
      hat: z.string().max(64).optional(),
      hat2: z.string().max(64).optional(),
      face: z.string().max(64).optional(),
      bodyColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/)
        .optional()
        .or(z.literal('')),
    })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest('Invalid profile details.');
  const { bio, avatarUrl, ...look } = parsed.data;
  const expected: Record<string, string> = {
    shirt: 'Shirt',
    pants: 'Pants',
    hat: 'Hat',
    hat2: 'Hat',
    face: 'Face',
  };
  for (const [slot, category] of Object.entries(expected)) {
    const itemId = look[slot as keyof typeof look];
    if (itemId) {
      const owned = await prisma.inventoryItem.findFirst({
        where: { userId, itemId, item: { category } },
      });
      if (!owned)
        return badRequest(`Choose an owned ${category.toLowerCase()} item for that slot.`);
    }
  }
  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { avatarConfig: true },
  });
  const existing =
    typeof current?.avatarConfig === 'object' &&
    current.avatarConfig !== null &&
    !Array.isArray(current.avatarConfig)
      ? (current.avatarConfig as Record<string, string>)
      : {};
  const config = {
    ...existing,
    ...Object.fromEntries(Object.entries(look).filter(([, v]) => v !== undefined)),
  };
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(bio !== undefined ? { bio } : {}),
      ...(avatarUrl !== undefined ? { avatarUrl: avatarUrl || null } : {}),
      avatarConfig: config as Prisma.InputJsonObject,
    },
    select: { username: true, bio: true, avatarUrl: true, avatarConfig: true },
  });
  return NextResponse.json(user);
}
