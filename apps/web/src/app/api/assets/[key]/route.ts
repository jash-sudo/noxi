import { GetObjectCommand } from '@aws-sdk/client-s3';
import { NextResponse } from 'next/server';
import { assetBucket, createAssetS3Client, usesS3Storage } from '@/lib/storage';

export const runtime = 'nodejs';
export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  if (!usesS3Storage()) {
    return NextResponse.json({ error: 'Asset not found.' }, { status: 404 });
  }
  const { key } = await params;
  if (!/^[a-f0-9-]+\.(png|jpg|webp|gif)$/.test(key)) {
    return NextResponse.json({ error: 'Asset not found.' }, { status: 404 });
  }
  try {
    const asset = await createAssetS3Client().send(
      new GetObjectCommand({ Bucket: assetBucket(), Key: key }),
    );
    if (!asset.Body) return NextResponse.json({ error: 'Asset not found.' }, { status: 404 });
    const body = await asset.Body.transformToByteArray();
    const responseBody = new Uint8Array(body.byteLength);
    responseBody.set(body);
    const ext = key.split('.').pop();
    const type = asset.ContentType ?? (ext === 'jpg' ? 'image/jpeg' : `image/${ext}`);
    return new NextResponse(responseBody.buffer, {
      headers: {
        'content-type': type,
        'cache-control': 'public, max-age=31536000, immutable',
        'x-content-type-options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Asset not found.' }, { status: 404 });
  }
}
