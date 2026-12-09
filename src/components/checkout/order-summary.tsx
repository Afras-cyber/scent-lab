"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { CartLine } from "@/components/cart/cart-line";
import { checkoutConfig } from "@/config";
import type { CartRow } from "@/features/cart/hooks";
import type { CheckoutDeliveryMethod } from "@/features/checkout/delivery";
import { formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = checkoutConfig.summary;

export type SummaryProps = {
  rows: CartRow[];
  subtotal: number;
  /** Offer savings already taken off the subtotal. */
  savings: number;
  method: CheckoutDeliveryMethod;
  /** `null` until a district is chosen (courier). */
  fee: number | null;
  /** Cash on Delivery handling charges; 0 when none. */
  handling: number;
  total: number;
  /** The last order attempt failed on this line. */
  highlightId?: string;
};

/** Desktop: a sticky card beside the form. */
export function OrderSummaryCard(props: SummaryProps) {
  const count = props.rows.reduce((n, r) => n + r.quantity, 0);
  return (
    <section
      aria-labelledby="order-summary-title"
      className="flex flex-col gap-4 rounded-[20px] bg-card p-6 shadow-sm"
    >
      <h2
        id="order-summary-title"
        className="flex items-baseline gap-2 font-sans text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase"
      >
        {copy.title}
        <span className="text-gold-ink">
          ·{" "}
          {fillMessage(
            count === 1
              ? checkoutConfig.drawer.itemCount.one
              : checkoutConfig.drawer.itemCount.other,
            { count },
          )}
        </span>
      </h2>
      <SummaryLines {...props} />
      <SummaryTotals {...props} />
    </section>
  );
}

/** Mobile: a "Show order summary · Rs X" bar above the form. */
export function OrderSummaryCollapsible(props: SummaryProps) {
  const [open, setOpen] = useState(false);
  return (
    <section className="overflow-hidden rounded-[20px] bg-card shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="order-summary-mobile"
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
      >
        <span className="flex items-center gap-1.5 text-sm font-semibold text-gold-ink">
          {open ? copy.hide : copy.show}
          <ChevronDown
            className={cn("size-4 transition-transform", open && "rotate-180")}
            aria-hidden
          />
        </span>
        <span className="text-base font-bold text-heading">
          {formatLKR(props.total)}
        </span>
      </button>
      {open && (
        <div
          id="order-summary-mobile"
          className="flex flex-col gap-4 border-t px-5 pt-1 pb-5"
        >
          <SummaryLines {...props} />
          <SummaryTotals {...props} />
        </div>
      )}
    </section>
  );
}

function SummaryLines({ rows, highlightId }: SummaryProps) {
  return (
    <ul className="divide-y">
      {rows.map((row) => (
        <CartLine
          key={row.variantId}
          row={row}
          compact
          highlight={highlightId === row.variantId}
        />
      ))}
    </ul>
  );
}

export function SummaryTotals({
  subtotal,
  savings,
  method,
  fee,
  handling,
  total,
}: SummaryProps) {
  return (
    <dl className="flex flex-col gap-2 border-t pt-4 text-sm">
      <div className="flex justify-between text-muted-foreground">
        <dt>{copy.subtotal}</dt>
        <dd className="font-semibold text-heading">{formatLKR(subtotal)}</dd>
      </div>
      <div className="flex justify-between gap-4 text-muted-foreground">
        <dt>{copy.delivery}</dt>
        <dd
          className={cn(
            "text-right font-semibold",
            method === "courier" && fee === 0 && "text-whatsapp",
            method === "courier" && fee !== 0 && "text-heading",
            (method === "flash" || fee === null) &&
              "font-normal text-muted-foreground",
          )}
        >
          {method === "flash"
            ? copy.flash
            : fee === 0
              ? copy.free
              : fee === null
                ? copy.deliveryPending
                : formatLKR(fee)}
        </dd>
      </div>
      {handling > 0 && (
        <div className="flex justify-between text-muted-foreground">
          <dt>{copy.handling}</dt>
          <dd className="font-semibold text-heading">{formatLKR(handling)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between border-t pt-3">
        <dt className="text-base font-bold text-heading">{copy.total}</dt>
        <dd className="text-2xl font-bold text-heading">{formatLKR(total)}</dd>
      </div>
      {savings > 0 && (
        <div className="text-right text-sm font-semibold text-whatsapp">
          <dt className="sr-only">{copy.savingsLabel}</dt>
          <dd>{fillMessage(copy.savings, { amount: formatLKR(savings) })}</dd>
        </div>
      )}
    </dl>
  );
}
