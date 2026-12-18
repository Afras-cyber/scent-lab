import "server-only";

import { Path, Rect, Svg } from "@react-pdf/renderer";

import { qrPath } from "@/lib/qr";

/** A QR code drawn as one vector path, with no image to embed. */
export function QrCode({
  value,
  size,
  color,
}: {
  value: string;
  size: number;
  color: string;
}) {
  const { d, size: box } = qrPath(value);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${box} ${box}`}>
      <Rect x={0} y={0} width={box} height={box} fill="#FFFFFF" />
      <Path d={d} fill={color} />
    </Svg>
  );
}
