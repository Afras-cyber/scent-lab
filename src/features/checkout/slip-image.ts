"use client";

// Phone photos of slips are often 5–12 MB, over the upload limit. Large images
// are redrawn in the browser (longest side 2000 px, JPEG) before uploading;
// the server converts them to WebP anyway.
const MAX_SIDE = 2000;
const KEEP_UNDER_BYTES = 1024 * 1024;

/**
 * A smaller copy of a large slip photo, or the file itself (PDFs, small
 * images, or when the browser can't decode it: the server checks it then).
 */
export async function shrinkSlip(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= KEEP_UNDER_BYTES) {
    return file;
  }
  try {
    // Applies the EXIF rotation, so sideways phone photos come out upright.
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], "slip.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
