"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { moveBanner } from "@/features/banners/admin-actions";
import type { AdminBannerRow } from "@/features/banners/admin-queries";
import type { BannerActionError } from "@/features/banners/schemas";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.banners;

const badge =
  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap";

const statusClass = {
  live: "bg-whatsapp/15 text-whatsapp",
  scheduled: "bg-gold/20 text-gold-ink",
  ended: "bg-muted text-muted-foreground",
  off: "bg-muted text-muted-foreground",
} as const;

function scheduleText(row: AdminBannerRow) {
  if (row.status === "ended" && row.endsAt) {
    return fillMessage(copy.endedOn, { date: formatDateTime(row.endsAt) });
  }
  const parts = [];
  if (row.startsAt && row.status !== "live") {
    parts.push(fillMessage(copy.from, { date: formatDateTime(row.startsAt) }));
  }
  if (row.endsAt) {
    parts.push(fillMessage(copy.until, { date: formatDateTime(row.endsAt) }));
  }
  return parts.join(" · ");
}

/** Hero banners in priority order, with buttons to move them. */
export function BannersList({ rows }: { rows: AdminBannerRow[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<BannerActionError | null>(null);

  const move = (id: string, direction: -1 | 1) => {
    setError(null);
    startTransition(async () => {
      const result = await moveBanner(id, direction).catch(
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
        {rows.map((b, i) => {
          const schedule = scheduleText(b);
          return (
            <li
              key={b.id}
              className={cn(
                "relative flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 transition-colors hover:bg-muted/40 sm:flex-nowrap sm:px-5",
                b.showing && "bg-gold/5",
              )}
            >
              <Image
                src={b.image}
                alt=""
                width={288}
                height={110}
                className="aspect-[1440/548] w-full shrink-0 rounded-xl bg-muted object-cover sm:w-40"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                {/* The link covers the whole row; the move buttons sit above it. */}
                <Link
                  href={`/admin/banners/${b.id}`}
                  className="truncate font-semibold text-heading after:absolute after:inset-0"
                >
                  {b.title}
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn(badge, statusClass[b.status])}>
                    {copy.statuses[b.status]}
                  </span>
                  {b.showing && (
                    <span
                      className={cn(
                        badge,
                        "bg-brand-deep text-brand-foreground",
                      )}
                    >
                      {copy.showing}
                    </span>
                  )}
                  {schedule && (
                    <span className="text-xs text-muted-foreground">
                      {schedule}
                    </span>
                  )}
                </div>
              </div>
              <div className="relative z-10 ml-auto flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${copy.moveUp}: ${b.title}`}
                  disabled={pending || i === 0}
                  onClick={() => move(b.id, -1)}
                >
                  <ArrowUp aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${copy.moveDown}: ${b.title}`}
                  disabled={pending || i === rows.length - 1}
                  onClick={() => move(b.id, 1)}
                >
                  <ArrowDown aria-hidden />
                </Button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
