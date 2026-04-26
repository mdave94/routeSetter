import sharp from 'sharp';
import { writeFile, unlink } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { nanoid } from 'nanoid';
import { env } from './env.js';

export interface ProcessedImage {
  filename: string;
  width: number;
  height: number;
}

const MAX_LONG_EDGE = 2048;
const JPEG_QUALITY = 82;

export async function processAndStoreImage(buffer: Buffer): Promise<ProcessedImage> {
  const filename = `${nanoid(16)}.jpg`;
  const outPath = resolve(env.UPLOADS_DIR, filename);

  const out = await sharp(buffer)
    .rotate()
    .resize({
      width: MAX_LONG_EDGE,
      height: MAX_LONG_EDGE,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    .withMetadata({ exif: undefined })
    .toBuffer({ resolveWithObject: true });

  await writeFile(outPath, out.data);

  return {
    filename,
    width: out.info.width,
    height: out.info.height,
  };
}

export async function rotateStoredImage(
  filename: string,
  direction: 'cw' | 'ccw',
): Promise<{ width: number; height: number }> {
  const path = resolve(env.UPLOADS_DIR, filename);
  const angle = direction === 'cw' ? 90 : -90;

  const out = await sharp(path)
    .rotate(angle)
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });

  await writeFile(path, out.data);
  return { width: out.info.width, height: out.info.height };
}

export async function deleteStoredImage(filename: string): Promise<void> {
  try {
    await unlink(resolve(env.UPLOADS_DIR, filename));
  } catch {
    // ignore missing files
  }
}

export function publicImageUrl(filename: string): string {
  return `${env.PUBLIC_BASE_URL}/uploads/${filename}`;
}

export function uploadsPathFor(filename: string): string {
  return join(env.UPLOADS_DIR, filename);
}
