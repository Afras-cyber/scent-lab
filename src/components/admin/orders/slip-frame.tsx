"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { adminConfig } from "@/config";
import type { SlipSize } from "@/features/orders/slip";

const copy = adminConfig.orders.slip.fit;
// CSS reference pixels per millimetre.
const PX_PER_MM = 96 / 25.4;

/**
 * Screen preview of the slip at its real sheet size: scaled down with `zoom`
 * to fit narrow screens, and checked for content taller than the sheet (the
 * printed slip cuts it off rather than running onto a second page). Print
 * ignores both: the page CSS resets the zoom.
 */
export function SlipFrame({
  size,
  widthMm,
  switchHref,
  check,
  children,
}: {
  size: SlipSize;
  widthMm: number;
  /** The same slip on A5, offered when A6 is too small. */
  switchHref: string;
  /** Warn when the content is taller than the sheet (not for the item list). */
  check: boolean;
  children: ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const box = wrap.current;
    const page = sheet.current;
    if (!box || !page) return;
    const measure = () => {
      setZoom(Math.min(1, box.clientWidth / (widthMm * PX_PER_MM)));
      setOverflows(check && page.scrollHeight > page.clientHeight + 1);
    };
    measure();
    // Fonts change line breaks, so check again once they are in.
    void document.fonts?.ready.then(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [widthMm, check]);

  return (
    <div className="flex flex-col gap-3">
      {overflows && (
        <p
          role="alert"
          className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive print:hidden"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {size === "a6" ? copy.tooLongA6 : copy.tooLong}
          {size === "a6" && (
            <Link href={switchHref} className="underline underline-offset-2">
              {copy.switchToA5}
            </Link>
          )}
        </p>
      )}
      <div ref={wrap} className="w-full">
        <div
          ref={sheet}
          style={{ zoom }}
          className="slip-sheet mx-auto border border-neutral-300 bg-white text-black shadow-sm print:border-0 print:shadow-none"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
