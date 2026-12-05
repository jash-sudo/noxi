import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  if (process.env.STORAGE_DRIVER !== 'minio') {
    return NextResponse.json({ error: 'Asset not found.' }, { status: 404 });
  }
  const { key } = await params;
  if (!/^[a-f0-9-]+\.(png|jpg|webp|gif)$/.test(key)) {
    return NextResponse.json({ error: 'Asset not found.' }, { status: 404 });
  }
  try {
    const protocol = process.env.MINIO_USE_SSL === 'true' ? 'https' : 'http';
    const client = new S3Client({
      region: 'us-east-1',
      endpoint: `${protocol}://${process.env.MINIO_ENDPOINT ?? 'localhost'}:${Number(process.env.MINIO_PORT ?? 9000)}`,
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.MINIO_ACCESS_KEY ?? 'blockstead',
        secretAccessKey: process.env.MINIO_SECRET_KEY ?? 'blockstead-secret',
      },
    });
    const asset = await client.send(
      new GetObjectCommand({ Bucket: process.env.MINIO_BUCKET ?? 'assets', Key: key }),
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
