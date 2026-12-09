"use client";

import type { PointerEvent, ReactNode } from "react";

/**
 * Grid that tracks the mouse over its `[data-spotlight]` cards and stores the
 * position as `--mx` / `--my` on the card, for a glow that follows the cursor.
 */
export function SpotlightGrid({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const card = (e.target as HTMLElement).closest<HTMLElement>(
      "[data-spotlight]",
    );
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    card.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }

  return (
    <div className={className} onPointerMove={onPointerMove}>
      {children}
    </div>
  );
}
