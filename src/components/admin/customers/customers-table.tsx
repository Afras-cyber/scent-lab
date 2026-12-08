import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { adminConfig } from "@/config";
import type { CustomerListRow } from "@/features/customers/admin-queries";
import { formatLKR, formatTimeAgo } from "@/lib/format";
import { formatLkPhone } from "@/lib/phone";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.customers;

export function orderCountText(count: number) {
  return fillMessage(
    count === 1 ? copy.orderCount.one : copy.orderCount.other,
    {
      count,
    },
  );
}

function Tags({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {tags.map((tag) => (
        <span
          key={tag}
          className="rounded-full bg-gold/15 px-2 py-0.5 text-xs font-semibold text-gold-ink"
        >
          {tag}
        </span>
      ))}
    </span>
  );
}

/** Customers as a table on large screens, as cards below. Rows open the customer. */
export function CustomersTable({ rows }: { rows: CustomerListRow[] }) {
  return (
    <>
      <ul className="flex flex-col gap-3 lg:hidden">
        {rows.map((c) => (
          <li key={c.id}>
            <Link
              href={`/admin/customers/${c.id}`}
              className="flex flex-col gap-2.5 rounded-[20px] border bg-card p-4 transition-colors active:bg-muted/50"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-medium text-heading">
                  {c.name}
                </span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {formatLkPhone(c.phone)} · {c.city}, {c.district}
                </span>
              </div>
              <Tags tags={c.tags} />
              <div className="flex items-center justify-between gap-3 border-t pt-3">
                <span className="font-display font-bold text-heading tabular-nums">
                  {formatLKR(c.spend)}
                </span>
                <span className="text-sm text-muted-foreground">
                  {orderCountText(c.deliveredOrders)} ·{" "}
                  {formatTimeAgo(c.lastOrderAt)}
                </span>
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
                {copy.columns.customer}
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                {copy.columns.orders}
              </th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">
                {copy.columns.spend}
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                {copy.columns.lastOrder}
              </th>
              <th scope="col" className="w-10">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((c) => (
              <tr
                key={c.id}
                className="group relative transition-colors hover:bg-muted/40"
              >
                <td className="max-w-80 px-5 py-4">
                  {/* The link covers the whole row. */}
                  <Link
                    href={`/admin/customers/${c.id}`}
                    className="block truncate font-medium text-heading after:absolute after:inset-0"
                  >
                    {c.name}
                  </Link>
                  <div className="truncate text-xs text-muted-foreground tabular-nums">
                    {formatLkPhone(c.phone)} · {c.city}, {c.district}
                  </div>
                  {c.tags.length > 0 && (
                    <div className="mt-1.5">
                      <Tags tags={c.tags} />
                    </div>
                  )}
                </td>
                <td className="px-5 py-4 whitespace-nowrap text-muted-foreground tabular-nums">
                  {fillMessage(copy.ordersOf, {
                    delivered: c.deliveredOrders,
                    all: c.allOrders,
                  })}
                </td>
                <td className="px-5 py-4 text-right font-semibold whitespace-nowrap text-heading tabular-nums">
                  {formatLKR(c.spend)}
                </td>
                <td className="px-5 py-4 whitespace-nowrap text-muted-foreground">
                  {formatTimeAgo(c.lastOrderAt)}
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
