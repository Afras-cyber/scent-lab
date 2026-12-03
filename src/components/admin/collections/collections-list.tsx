"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { moveCollection } from "@/features/collections/admin-actions";
import type { AdminCollectionRow } from "@/features/collections/admin-queries";
import type { CollectionActionError } from "@/features/collections/schemas";
import { FALLBACK_PRODUCT_IMAGE } from "@/lib/images";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.collections;

const badge =
  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap";

function productCount(count: number) {
  if (count === 0) return copy.products.zero;
  return count === 1
    ? copy.products.one
    : fillMessage(copy.products.other, { count });
}

/** Collections in shop order, with buttons to move them up or down. */
export function CollectionsList({ rows }: { rows: AdminCollectionRow[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<CollectionActionError | null>(null);

  const move = (id: string, direction: -1 | 1) => {
    setError(null);
    startTransition(async () => {
      const result = await moveCollection(id, direction).catch(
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
        {rows.map((c, i) => (
          <li
            key={c.id}
            className="relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40 sm:px-5"
          >
            <Image
              src={c.image ?? FALLBACK_PRODUCT_IMAGE}
              alt=""
              width={48}
              height={48}
              className={cn(
                "size-12 shrink-0 rounded-xl bg-muted object-cover",
                !c.image && "opacity-50",
              )}
            />
            <div className="flex min-w-0 flex-1 flex-col">
              {/* The link covers the whole row; the move buttons sit above it. */}
              <Link
                href={`/admin/collections/${c.id}`}
                className="truncate font-semibold text-heading after:absolute after:inset-0"
              >
                {c.name}
              </Link>
              <span className="truncate text-xs text-muted-foreground">
                {/* Phones show only the count; names need the room. */}
                <span className="max-sm:hidden">/collections/{c.slug} · </span>
                {productCount(c.productCount)}
              </span>
            </div>
            <span
              className={cn(
                badge,
                c.isActive
                  ? "bg-whatsapp/15 text-whatsapp max-sm:hidden"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {c.isActive ? copy.active : copy.hidden}
            </span>
            <div className="relative z-10 flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`${copy.moveUp}: ${c.name}`}
                disabled={pending || i === 0}
                onClick={() => move(c.id, -1)}
              >
                <ArrowUp aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`${copy.moveDown}: ${c.name}`}
                disabled={pending || i === rows.length - 1}
                onClick={() => move(c.id, 1)}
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
