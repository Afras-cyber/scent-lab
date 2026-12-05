import { ArrowRight, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export type StatTone = "amber" | "blue" | "olive" | "violet";

const bars: Record<StatTone, string> = {
  amber: "bg-stat-amber",
  blue: "bg-stat-blue",
  olive: "bg-stat-olive",
  violet: "bg-stat-violet",
};

export type StatCardProps = {
  label: string;
  value: number;
  icon: LucideIcon;
  href: string;
  action: string;
  tone: StatTone;
};

/** Dashboard count: coloured top bar, icon, number, label and a link. */
export function StatCard({
  label,
  value,
  icon: Icon,
  href,
  action,
  tone,
}: StatCardProps) {
  return (
    <Link
      href={href}
      className="group relative flex h-full flex-col gap-3 overflow-hidden rounded-[20px] border bg-card p-4 transition-colors hover:border-gold/60 sm:p-5"
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-4 top-0 h-1.5 rounded-b-md sm:inset-x-5",
          bars[tone],
        )}
      />
      <span className="mt-2 inline-flex size-11 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="font-display text-3xl font-bold text-heading tabular-nums">
          {value}
        </span>
        <span className="text-sm text-muted-foreground sm:text-base">
          {label}
        </span>
      </span>
      <span className="mt-auto inline-flex items-center gap-1.5 font-display text-sm font-semibold text-heading">
        {action}
        <ArrowRight
          className="size-4 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </span>
    </Link>
  );
}
