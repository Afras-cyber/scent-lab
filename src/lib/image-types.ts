// Uploadable photos (products, collections). Checked in the browser before
// uploading and again on the server; the buckets enforce the same limits.
export const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** True for a non-empty JPG, PNG, WebP or AVIF file up to 5 MB. */
export function isUploadableImage(file: unknown): file is File {
  return (
    file instanceof File &&
    file.size > 0 &&
    file.size <= MAX_IMAGE_BYTES &&
    IMAGE_TYPES.includes(file.type as (typeof IMAGE_TYPES)[number])
  );
}
