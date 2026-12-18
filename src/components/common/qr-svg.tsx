import "server-only";

import { qrPath } from "@/lib/qr";

/** A QR code as inline SVG, black on white, for pages that print. */
export function QrSvg({
  value,
  label,
  className,
}: {
  value: string;
  /** What scanning it opens, for screen readers. */
  label: string;
  className?: string;
}) {
  const { d, size } = qrPath(value);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}
