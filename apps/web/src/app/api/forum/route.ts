import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@blockstead/database';
import { badRequest, rateLimit, requireUser, sameOrigin } from '@/lib/http';
export async function GET() {
  const categories = await prisma.forumCategory.findMany({
    include: { _count: { select: { threads: true } } },
    orderBy: { name: 'asc' },
  });
  const threads = await prisma.forumThread.findMany({
    include: {
      author: { select: { username: true } },
      category: true,
      _count: { select: { replies: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  return NextResponse.json({ categories, threads });
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return badRequest('Invalid origin.', 403);
  const authorId = await requireUser();
  if (!authorId) return badRequest('Sign in first.', 401);
  if (!rateLimit(`forum:${authorId}`, 10)) return badRequest('Please slow down.', 429);
  const data = z
    .object({
      categoryId: z.string().optional(),
      category: z.string().optional(),
      title: z.string().trim().min(4).max(120),
      body: z.string().trim().min(10).max(5000),
    })
    .safeParse(await req.json().catch(() => null));
  if (!data.success) return badRequest('Add a title and a longer description.');
  let categoryId = data.data.categoryId;
  if (!categoryId) {
    const name = data.data.category || 'General';
    categoryId = (
      await prisma.forumCategory.upsert({
        where: { name },
        create: { name, description: 'Community discussions' },
        update: {},
      })
    ).id;
  }
  return NextResponse.json(
    await prisma.forumThread.create({
      data: { authorId, categoryId, title: data.data.title, body: data.data.body },
    }),
    { status: 201 },
  );
}
