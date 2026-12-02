import type { OrderListParams } from "@/features/orders/schemas";

/**
 * `/admin/orders` with these filters. Changing a filter goes back to page 1
 * unless `page` is given.
 */
export function ordersHref(
  current: OrderListParams,
  change: Partial<OrderListParams> = {},
): string {
  const next = { ...current, page: 1, ...change };
  const params = new URLSearchParams();
  if (next.status) params.set("status", next.status);
  if (next.payment) params.set("payment", next.payment);
  if (next.q) params.set("q", next.q);
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `/admin/orders?${query}` : "/admin/orders";
}
