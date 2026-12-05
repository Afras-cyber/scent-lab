"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { moveOffer } from "@/features/offers/admin-actions";
import type { AdminOfferRow } from "@/features/offers/admin-queries";
import { offerBadge } from "@/features/offers/display";
import type { OfferActionError } from "@/features/offers/schemas";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.offers;

const badge =
  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap";

const statusClass = {
  live: "bg-whatsapp/15 text-whatsapp",
  scheduled: "bg-gold/20 text-gold-ink",
  ended: "bg-muted text-muted-foreground",
  off: "bg-muted text-muted-foreground",
} as const;

function scopeText(row: AdminOfferRow) {
  if (row.scope === "all") return copy.scopes.all;
  const unit = copy.scopes[row.scope];
  return fillMessage(row.picked === 1 ? unit.one : unit.other, {
    count: row.picked,
  });
}

function scheduleText(row: AdminOfferRow) {
  if (row.status === "ended") {
    return fillMessage(copy.endedOn, { date: formatDateTime(row.endsAt) });
  }
  const parts = [];
  if (row.startsAt && row.status !== "live") {
    parts.push(fillMessage(copy.from, { date: formatDateTime(row.startsAt) }));
  }
  parts.push(fillMessage(copy.until, { date: formatDateTime(row.endsAt) }));
  return parts.join(" · ");
}

/** Offers in priority order, with buttons to move them. */
export function OffersList({ rows }: { rows: AdminOfferRow[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<OfferActionError | null>(null);

  const move = (id: string, direction: -1 | 1) => {
    setError(null);
    startTransition(async () => {
      const result = await moveOffer(id, direction).catch(
        () => ({ ok: false, error: "SERVER_ERROR" }) as const,
      );
      if (!result.ok) setError(result.error);
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {copy.errors[error]}
        </p>
      )}
      <ol className="flex flex-col divide-y overflow-hidden rounded-[20px] border bg-card">
        {rows.map((o, i) => (
          <li
            key={o.id}
            className={cn(
              "relative flex items-center gap-4 px-4 py-4 transition-colors hover:bg-muted/40 sm:px-5",
              o.inBar && "bg-gold/5",
            )}
          >
            <span
              className={cn(
                "flex h-12 w-20 shrink-0 items-center justify-center rounded-xl px-1.5 text-center text-xs leading-tight font-bold sm:w-24 sm:text-sm",
                o.status === "live"
                  ? "bg-brand-gradient text-brand-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {offerBadge(o)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              {/* The link covers the whole row; the move buttons sit above it. */}
              <Link
                href={`/admin/offers/${o.id}`}
                className="truncate font-semibold text-heading after:absolute after:inset-0"
              >
                {o.title}
              </Link>
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn(badge, statusClass[o.status])}>
                  {copy.statuses[o.status]}
                </span>
                {o.inBar && (
                  <span
                    className={cn(badge, "bg-brand-deep text-brand-foreground")}
                  >
                    {copy.inBar}
                  </span>
                )}
                <span className="text-xs text-muted-foreground">
                  {scopeText(o)} · {scheduleText(o)}
                </span>
              </div>
            </div>
            <div className="relative z-10 ml-auto flex shrink-0 gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`${copy.moveUp}: ${o.title}`}
                disabled={pending || i === 0}
                onClick={() => move(o.id, -1)}
              >
                <ArrowUp aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`${copy.moveDown}: ${o.title}`}
                disabled={pending || i === rows.length - 1}
                onClick={() => move(o.id, 1)}
              >
                <ArrowDown aria-hidden />
              </Button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
