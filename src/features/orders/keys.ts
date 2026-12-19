/** TanStack Query keys for admin orders. */
export const orderKeys = {
  all: ["admin-orders"] as const,
  quickSearch: (q: string) => [...orderKeys.all, "quick-search", q] as const,
  alerts: () => [...orderKeys.all, "alerts"] as const,
};
