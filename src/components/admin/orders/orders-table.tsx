import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { adminConfig } from "@/config";
import type { OrderListRow } from "@/features/orders/admin-queries";
import { formatDateTime, formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

import { OrderStatusBadge, PaymentBadge } from "./order-badges";

const copy = adminConfig.orders;

function itemCount(count: number) {
  return count === 1
    ? copy.itemCount.one
    : fillMessage(copy.itemCount.other, { count });
}

/** Orders as a table on large screens, as cards below. Rows open the order. */
export function OrdersTable({ rows }: { rows: OrderListRow[] }) {
  return (
    <>
      <ul className="flex flex-col gap-3 lg:hidden">
        {rows.map((o) => (
          <li key={o.id}>
            <Link
              href={`/admin/orders/${o.code}`}
              className="flex flex-col gap-3 rounded-[20px] border bg-card p-4 transition-colors hover:border-gold/60"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col">
                  <span className="font-semibold text-heading">{o.code}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(o.placedAt)}
                  </span>
                </div>
                <OrderStatusBadge status={o.status} />
              </div>
              <div className="flex min-w-0 flex-col text-sm">
                <span className="truncate font-medium text-heading">
                  {o.customerName}
                </span>
                <span className="truncate text-muted-foreground">
                  {o.city}, {o.district} · {itemCount(o.itemCount)} ·{" "}
                  {copy.deliveryMethods[o.deliveryMethod]}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-heading">
                  {formatLKR(o.total)}
                </span>
                <PaymentBadge status={o.paymentStatus} />
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <div className="overflow-hidden rounded-[20px] border bg-card max-lg:hidden">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs tracking-wide text-muted-foreground uppercase">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">
                {copy.columns.order}
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                {copy.columns.customer}
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                {copy.columns.items}
              </th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">
                {copy.columns.total}
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                {copy.columns.payment}
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                {copy.columns.status}
              </th>
              <th scope="col" className="w-10">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((o) => (
              <tr
                key={o.id}
                className="group relative transition-colors hover:bg-muted/40"
              >
                <td className="px-5 py-4">
                  {/* The link covers the whole row. */}
                  <Link
                    href={`/admin/orders/${o.code}`}
                    className="font-semibold text-heading after:absolute after:inset-0"
                  >
                    {o.code}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    {formatDateTime(o.placedAt)}
                  </div>
                </td>
                <td className="max-w-64 px-5 py-4">
                  <div className="truncate font-medium text-heading">
                    {o.customerName}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 font-semibold",
                        o.deliveryMethod === "flash"
                          ? "bg-gold/15 text-gold-ink"
                          : "bg-muted text-heading",
                      )}
                    >
                      {copy.deliveryMethods[o.deliveryMethod]}
                    </span>
                    <span className="truncate">
                      {o.city}, {o.district}
                    </span>
                  </div>
                </td>
                <td className="px-5 py-4 whitespace-nowrap text-muted-foreground">
                  {itemCount(o.itemCount)}
                </td>
                <td className="px-5 py-4 text-right font-semibold whitespace-nowrap text-heading tabular-nums">
                  {formatLKR(o.total)}
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-col items-start gap-1">
                    <PaymentBadge status={o.paymentStatus} />
                    <span className="text-xs whitespace-nowrap text-muted-foreground">
                      {copy.paymentMethods[o.paymentMethod]}
                    </span>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <OrderStatusBadge status={o.status} />
                </td>
                <td className="pr-4">
                  <ChevronRight
                    className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
