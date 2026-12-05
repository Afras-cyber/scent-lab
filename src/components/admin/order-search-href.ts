import { normalizeOrderCode } from "@/lib/order-code";

/**
 * The orders list searching for `query`. It already finds codes, phones and
 * names; a code is tidied first so the box there reads `AYD-10482`.
 */
export function ordersSearchHref(query: string): string {
  const q = query.trim();
  if (!q) return "/admin/orders";
  return `/admin/orders?q=${encodeURIComponent(normalizeOrderCode(q) ?? q)}`;
}

/** Marks the inputs the "/" shortcut can focus. The page's own box wins. */
export const SEARCH_ATTR = "data-order-search";
