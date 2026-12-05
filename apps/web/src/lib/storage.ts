import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const allowed = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
]);
export async function saveImage(file: File): Promise<{ url: string; key: string }> {
  if (!allowed.has(file.type)) throw new Error('Use a PNG, JPEG, WebP, or GIF image.');
  if (file.size < 1 || file.size > 5 * 1024 * 1024)
    throw new Error('Images must be smaller than 5 MB.');
  const ext = allowed.get(file.type)!;
  const key = `${randomUUID()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const valid =
    file.type === 'image/png'
      ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : file.type === 'image/jpeg'
        ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
        : file.type === 'image/gif'
          ? ['GIF87a', 'GIF89a'].includes(bytes.subarray(0, 6).toString('ascii'))
          : bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
            bytes.subarray(8, 12).toString('ascii') === 'WEBP';
  if (!valid) throw new Error('The image contents do not match the selected file type.');
  if (process.env.STORAGE_DRIVER === 'minio') {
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
    const bucket = process.env.MINIO_BUCKET ?? 'assets';
    try {
      await client.send(new HeadBucketCommand({ Bucket: bucket }));
    } catch {
      await client.send(new CreateBucketCommand({ Bucket: bucket }));
    }
    await client.send(
      new PutObjectCommand({ Bucket: bucket, Key: key, Body: bytes, ContentType: file.type }),
    );
    return { key, url: `/api/assets/${key}` };
  }
  const directory = path.resolve(process.env.UPLOAD_DIR ?? './public/uploads');
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, key), bytes, { flag: 'wx' });
  return { key, url: `/uploads/${key}` };
}
