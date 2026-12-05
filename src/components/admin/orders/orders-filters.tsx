import { Banknote, Search, X } from "lucide-react";
import Form from "next/form";
import Link from "next/link";

import { SEARCH_ATTR } from "@/components/admin/order-search-href";
import { adminConfig } from "@/config";
import type { OrderCounts } from "@/features/orders/admin-queries";
import type { OrderListParams } from "@/features/orders/schemas";
import { ORDER_STATUSES } from "@/features/orders/status";
import { cn } from "@/lib/utils";

import { ordersHref } from "./orders-href";

const copy = adminConfig.orders;

const pill =
  "inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap transition-colors";

/** Status tabs with counts, the bank transfer filter and search. All in the URL. */
export function OrdersFilters({
  params,
  counts,
}: {
  params: OrderListParams;
  counts: OrderCounts;
}) {
  const tabs = [
    { status: undefined, label: copy.all, count: counts.all },
    ...ORDER_STATUSES.map((status) => ({
      status,
      label: copy.statuses[status],
      count: counts[status],
    })),
  ];
  const awaiting = params.payment === "awaiting_verification";

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label={copy.columns.status}>
        <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto max-sm:-mx-4 max-sm:px-4 sm:flex-wrap">
          {tabs.map((tab) => {
            const active = params.status === tab.status;
            return (
              <li key={tab.label}>
                <Link
                  href={ordersHref(params, { status: tab.status })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    pill,
                    active
                      ? "bg-brand-deep font-semibold text-brand-foreground"
                      : "border bg-card text-heading hover:bg-muted",
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "text-xs tabular-nums",
                      active
                        ? "text-brand-foreground/70"
                        : "text-muted-foreground",
                    )}
                  >
                    {tab.count}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Form
          action="/admin/orders"
          role="search"
          className="relative flex-1 sm:max-w-md"
        >
          {params.status && (
            <input type="hidden" name="status" value={params.status} />
          )}
          {params.payment && (
            <input type="hidden" name="payment" value={params.payment} />
          )}
          <label htmlFor="orders-q" className="sr-only">
            {copy.search.label}
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            key={params.q ?? ""}
            id="orders-q"
            name="q"
            type="search"
            defaultValue={params.q}
            placeholder={copy.search.placeholder}
            maxLength={100}
            {...{ [SEARCH_ATTR]: "page" }}
            className="h-12 w-full rounded-full border border-input bg-card pr-12 pl-11 text-base text-heading outline-none placeholder:text-muted-foreground/80 focus-visible:border-gold focus-visible:ring-[3px] focus-visible:ring-ring/30 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
          />
          {params.q ? (
            <Link
              href={ordersHref(params, { q: undefined })}
              aria-label={copy.search.clear}
              className="absolute top-1/2 right-1.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-heading"
            >
              <X className="size-4" aria-hidden />
            </Link>
          ) : (
            <button type="submit" className="sr-only">
              {copy.search.submit}
            </button>
          )}
        </Form>

        <Link
          href={ordersHref(params, {
            payment: awaiting ? undefined : "awaiting_verification",
          })}
          aria-pressed={awaiting}
          className={cn(
            pill,
            "h-11 w-fit max-sm:w-full max-sm:justify-center",
            awaiting
              ? "bg-gold font-semibold text-brand-deep"
              : "border bg-card text-heading hover:bg-muted",
          )}
        >
          <Banknote className="size-4" aria-hidden />
          {copy.awaitingPayment}
          <span className="text-xs tabular-nums opacity-70">
            {counts.awaitingPayment}
          </span>
        </Link>
      </div>
    </div>
  );
}
