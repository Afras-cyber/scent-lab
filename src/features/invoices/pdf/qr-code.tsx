import "server-only";

import { Path, Rect, Svg } from "@react-pdf/renderer";
import QRCode from "qrcode";

/** Quiet zone around the code, in modules (the spec asks for 4). */
const QUIET = 4;

/**
 * A QR code drawn as one vector path: sharp at any zoom or print size, no
 * image to embed, and the same bytes for the same text.
 */
export function QrCode({
  value,
  size,
  color,
}: {
  value: string;
  size: number;
  color: string;
}) {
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

  const box = n + QUIET * 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${box} ${box}`}>
      <Rect x={0} y={0} width={box} height={box} fill="#FFFFFF" />
      <Path d={d} fill={color} />
    </Svg>
  );
}
