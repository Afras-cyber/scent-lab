import "server-only";

import QRCode from "qrcode";

/** Quiet zone around the code, in modules (the spec asks for 4). */
const QUIET = 4;

/**
 * A QR code as one SVG path in a `size` × `size` box (modules, quiet zone
 * included): sharp at any print size, and the same output for the same text.
 * Used by the invoice PDF and the packing slip.
 */
export function qrPath(value: string): { d: string; size: number } {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
  const n = modules.size;

  // One rectangle per run of dark modules in a row keeps the path short.
  let d = "";
  for (let y = 0; y < n; y++) {
    let x = 0;
    while (x < n) {
      if (!modules.get(y, x)) {
        x++;
        continue;
      }
      const start = x;
      while (x < n && modules.get(y, x)) x++;
      d += `M${start + QUIET} ${y + QUIET}h${x - start}v1h${start - x}z`;
    }
  }
  return { d, size: n + QUIET * 2 };
}
