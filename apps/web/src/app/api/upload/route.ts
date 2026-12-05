import { NextResponse } from 'next/server';
import { prisma } from '@blockstead/database';
import { saveImage } from '@/lib/storage';
import { badRequest, rateLimit, requireUser, sameOrigin } from '@/lib/http';
export const runtime = 'nodejs';
export async function POST(req: Request) {
  if (!sameOrigin(req)) return badRequest('Invalid origin.', 403);
  const length = Number(req.headers.get('content-length') ?? 0);
  if (length > 5 * 1024 * 1024 + 128 * 1024)
    return badRequest('Uploads must be smaller than 5 MB.', 413);
  const userId = await requireUser();
  if (!userId) return badRequest('Sign in to upload.', 401);
  if (!rateLimit(`upload:${userId}`, 10, 60_000)) return badRequest('Upload limit reached.', 429);
  try {
    const data = await req.formData();
    const file = data.get('file');
    if (!(file instanceof File)) return badRequest('Choose an image file.');
    const type = String(data.get('type') ?? 'OTHER');
    if (!['AVATAR', 'THUMBNAIL', 'SHIRT', 'PANTS', 'HAT', 'FACE', 'OTHER'].includes(type))
      return badRequest('Invalid asset type.');
    const saved = await saveImage(file);
    const asset = await prisma.asset.create({
      data: {
        name: file.name.slice(0, 100) || saved.key,
        url: saved.url,
        mimeType: file.type,
        size: file.size,
        type: type as 'AVATAR' | 'THUMBNAIL' | 'SHIRT' | 'PANTS' | 'HAT' | 'FACE' | 'OTHER',
        creatorId: userId,
      },
    });
    return NextResponse.json(asset, { status: 201 });
  } catch (e) {
    return badRequest(e instanceof Error ? e.message : 'Upload failed.');
  }
}
