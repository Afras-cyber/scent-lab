"use client";

import { Minus, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { productHref } from "@/components/product/product-card";
import { checkoutConfig, commerceConfig } from "@/config";
import { useCartDrawerStore } from "@/features/cart/drawer-store";
import type { CartRow } from "@/features/cart/hooks";
import { useCartStore } from "@/features/cart/store";
import { formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = checkoutConfig.drawer;

/** One cart line: thumbnail, notes, name, size, quantity stepper, price, Remove. */
export function CartLine({
  row,
  highlight = false,
}: {
  row: CartRow;
  /** The last order attempt failed on this line. */
  highlight?: boolean;
}) {
  const setQuantity = useCartStore((s) => s.setQuantity);
  const remove = useCartStore((s) => s.remove);
  const closeDrawer = useCartDrawerStore((s) => s.setOpen);
  const { item, quantity, loading } = row;

  if (loading) {
    return (
      <li className="flex gap-4 py-4" aria-busy>
        <span className="size-16 shrink-0 animate-pulse rounded-xl bg-muted" />
        <span className="flex flex-1 flex-col gap-2 pt-1">
          <span className="h-3 w-24 animate-pulse rounded bg-muted" />
          <span className="h-4 w-36 animate-pulse rounded bg-muted" />
        </span>
      </li>
    );
  }

  const issue = !item
    ? copy.unavailable
    : item.stock <= 0
      ? copy.soldOut
      : quantity > item.stock
        ? fillMessage(copy.onlyLeft, { count: item.stock })
        : null;
  const max = item
    ? Math.min(item.stock, commerceConfig.maxQtyPerLine)
    : quantity;

  return (
    <li
      className={cn(
        "flex gap-4 py-4",
        highlight && "-mx-3 rounded-2xl bg-destructive/5 px-3",
      )}
    >
      <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
        {item && (
          <Image
            src={item.product.image.src}
            alt=""
            fill
            sizes="64px"
            className="object-cover"
          />
        )}
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {item && item.product.notes.length > 0 && (
          <p className="truncate text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            {item.product.notes.join(" · ")}
          </p>
        )}
        <p className="font-serif text-[17px] leading-snug text-heading">
          {item ? (
            <Link
              href={productHref(item.product.slug)}
              onClick={() => closeDrawer(false)}
              className="hover:underline"
            >
              {item.product.name}
            </Link>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </p>
        {item && <p className="text-xs text-muted-foreground">{item.label}</p>}

        {item && item.stock > 0 && (
          <div
            role="group"
            aria-label={`Quantity of ${item.product.name}`}
            className="mt-1 flex h-9 w-fit items-center gap-1 rounded-full border bg-card px-1"
          >
            <button
              type="button"
              onClick={() => setQuantity(row.variantId, quantity - 1)}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
              className="inline-flex size-7 items-center justify-center rounded-full text-heading transition-colors hover:bg-muted disabled:opacity-40"
            >
              <Minus className="size-3.5" aria-hidden />
            </button>
            <output
              className="w-6 text-center text-sm font-semibold text-heading"
              aria-live="polite"
            >
              {quantity}
            </output>
            <button
              type="button"
              onClick={() => setQuantity(row.variantId, quantity + 1)}
              disabled={quantity >= max}
              aria-label="Increase quantity"
              className="inline-flex size-7 items-center justify-center rounded-full text-heading transition-colors hover:bg-muted disabled:opacity-40"
            >
              <Plus className="size-3.5" aria-hidden />
            </button>
          </div>
        )}

        {issue && (
          <p className="text-xs font-medium text-destructive" role="alert">
            {issue}
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        {item && (
          <p className="font-bold text-heading">
            {formatLKR(item.price * quantity)}
          </p>
        )}
        <button
          type="button"
          onClick={() => remove(row.variantId)}
          className="text-xs text-muted-foreground underline-offset-2 hover:text-heading hover:underline"
        >
          {copy.remove}
          {item && <span className="sr-only"> {item.product.name}</span>}
        </button>
      </div>
    </li>
  );
}
