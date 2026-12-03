import "server-only";

import sharp, { type OutputInfo } from "sharp";

/**
 * Turns an uploaded photo upright, fits it in `size`×`size`, converts it to
 * WebP and drops the metadata (phone photos carry GPS). Null when the file
 * isn't a readable image.
 */
export async function toWebp(
  file: File,
  size: number,
): Promise<{ data: Buffer; info: OutputInfo } | null> {
  try {
    return await sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 50_000_000,
    })
      .rotate()
      .resize({
        width: size,
        height: size,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return null;
  }
}
