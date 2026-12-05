import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type PillTone = "gold" | "blue" | "green" | "red" | "neutral" | "dark";

const tones: Record<PillTone, string> = {
  gold: "bg-gold/20 text-gold-ink",
  blue: "bg-stat-blue/12 text-stat-blue",
  green: "bg-whatsapp/15 text-whatsapp",
  red: "bg-destructive/10 text-destructive",
  neutral: "bg-muted text-muted-foreground",
  dark: "bg-brand-deep text-brand-foreground",
};

/** Soft rounded label for statuses (orders, payments, accounts). */
export function StatusPill({
  tone,
  children,
  className,
}: {
  tone: PillTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-[13px] leading-5 font-semibold whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
