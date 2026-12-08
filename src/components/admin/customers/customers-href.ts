import type { CustomerListParams } from "@/features/customers/schemas";

/**
 * `/admin/customers` with these filters. Changing a filter goes back to
 * page 1 unless `page` is given.
 */
export function customersHref(
  current: CustomerListParams,
  change: Partial<CustomerListParams> = {},
): string {
  const next = { ...current, page: 1, ...change };
  const params = new URLSearchParams();
  if (next.sort !== "spend") params.set("sort", next.sort);
  if (next.tag) params.set("tag", next.tag);
  if (next.q) params.set("q", next.q);
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `/admin/customers?${query}` : "/admin/customers";
}
