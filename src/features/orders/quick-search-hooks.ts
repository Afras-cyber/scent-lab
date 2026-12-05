"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { useDebouncedValue } from "@/hooks/use-debounced-value";

import type { QuickSearchRow } from "./admin-queries";
import { orderKeys } from "./keys";

const DEBOUNCE_MS = 200;

async function fetchOrders(
  q: string,
  signal: AbortSignal,
): Promise<QuickSearchRow[]> {
  const res = await fetch(
    `/admin/orders/search?${new URLSearchParams({ q })}`,
    {
      signal,
    },
  );
  // A signed-out session is redirected to the login page (HTML).
  if (!res.ok || !res.headers.get("content-type")?.includes("json")) {
    throw new Error(`Order search failed (${res.status})`);
  }
  return res.json();
}

/**
 * The popup's results for `query`, debounced. Earlier results stay on screen
 * while the next query loads, so only the first search shows the skeleton.
 */
export function useOrderQuickSearch(query: string) {
  const q = useDebouncedValue(query.trim(), DEBOUNCE_MS);
  const enabled = q.length > 0;
  const result = useQuery({
    queryKey: orderKeys.quickSearch(q),
    queryFn: ({ signal }) => fetchOrders(q, signal),
    enabled,
    staleTime: 30 * 1000,
    placeholderData: keepPreviousData,
  });
  return {
    ...result,
    /** The query the shown results belong to (lags while typing). */
    settledQuery: q,
    enabled,
  };
}
