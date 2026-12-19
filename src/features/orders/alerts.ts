import { adminConfig } from "@/config";
import { formatLKR } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

import type { OrderAlertRow } from "./admin-queries";

// New-order alerts: pure helpers shared by the panel and its tests. No Zod
// here, since every panel page loads this.

const copy = adminConfig.orders.alerts;
const TITLE_COUNT = /^\(\d+\) /;

/** The tab title with `(N) ` in front while N orders wait unseen. */
export function alertTitle(count: number, title: string): string {
  const base = title.replace(TITLE_COUNT, "");
  return count > 0 ? `(${count > 99 ? "99+" : count}) ${base}` : base;
}

/** First name only: enough to recognise the order on a shared screen. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}

/** The computer notification's title and body for one order. */
export function notificationText(order: OrderAlertRow) {
  return {
    title: fillMessage(copy.notificationTitle, { code: order.code }),
    body: fillMessage(copy.notificationBody, {
      name: firstName(order.customerName),
      total: formatLKR(order.total),
      payment: adminConfig.orders.paymentMethods[order.paymentMethod],
    }),
  };
}

/** The orders not alerted yet; their ids are added to `seen`. */
export function unseenOrders(
  seen: Set<string>,
  orders: readonly OrderAlertRow[],
): OrderAlertRow[] {
  return orders.filter((o) => !seen.has(o.id) && Boolean(seen.add(o.id)));
}
