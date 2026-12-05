import { commerceConfig } from "@/config";

// Bank slips (checkout). Checked in the browser before uploading and again on
// the server, where the type comes from the file's first bytes, not its name.

export type SlipType = (typeof commerceConfig.slip.types)[number];

/** Problem with a picked file, or null when it can be uploaded. */
export function slipFileProblem(file: File): "invalid" | "tooLarge" | null {
  if (file.size === 0) return "invalid";
  if (!commerceConfig.slip.types.includes(file.type as SlipType)) {
    return "invalid";
  }
  return file.size > commerceConfig.slip.maxBytes ? "tooLarge" : null;
}

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((b, i) => bytes[offset + i] === b);

/** The real type of a slip from its magic bytes; null for anything else. */
export function sniffSlipType(bytes: Uint8Array): SlipType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }
  // "RIFF" <size> "WEBP"
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }
  // "%PDF-"
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    return "application/pdf";
  }
  return null;
}
