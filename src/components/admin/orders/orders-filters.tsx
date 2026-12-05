import { Banknote } from "lucide-react";
import Link from "next/link";

import { adminConfig } from "@/config";
import type { OrderCounts } from "@/features/orders/admin-queries";
import type { OrderListParams } from "@/features/orders/schemas";
import { ORDER_STATUSES } from "@/features/orders/status";
import { cn } from "@/lib/utils";

import { ordersHref } from "./orders-href";
import { OrdersSearchBox } from "./orders-search-box";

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
        <OrdersSearchBox params={params} />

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
