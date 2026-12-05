import Link from "next/link";
import type { ReactNode } from "react";

import { adminConfig } from "@/config";
import type { DashboardOrder } from "@/features/admin/dashboard";
import { formatLKR, formatTimeAgo } from "@/lib/format";

/**
 * One order in a dashboard list: code · name and total · payment · time on
 * the left (a link to the order), the pill and actions on the right. In a
 * narrow list (phones, or beside the Today panel) they move to their own
 * row; the list is the container (`@container`).
 */
export function DashboardOrderRow({
  order,
  children,
}: {
  order: DashboardOrder;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-col gap-3 py-4 @xl:flex-row @xl:items-center @xl:justify-between @xl:gap-4">
      <Link
        href={`/admin/orders/${order.code}`}
        className="group flex min-w-0 flex-col gap-1"
      >
        <span className="truncate font-display font-semibold text-heading group-hover:underline">
          {order.code} · {order.customerName}
        </span>
        <span className="text-sm text-muted-foreground">
          {formatLKR(order.total)} ·{" "}
          {adminConfig.orders.paymentMethods[order.paymentMethod]} ·{" "}
          {formatTimeAgo(order.placedAt)}
        </span>
      </Link>
      <div className="flex shrink-0 items-center justify-between gap-2 @xl:justify-end">
        {children}
      </div>
    </li>
  );
}
