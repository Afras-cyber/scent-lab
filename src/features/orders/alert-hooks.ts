"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { adminConfig } from "@/config";

import type { OrderAlertRow, OrderAlerts } from "./admin-queries";
import { unseenOrders } from "./alerts";
import { orderKeys } from "./keys";

const POLL_MS = adminConfig.orders.alerts.pollSeconds * 1000;
const LEADER_LOCK = "ayad-order-alerts";

/** What the server rendered: the badge count and where polling starts. */
export type OrderAlertStart = Pick<OrderAlerts, "pending" | "latestAt">;
const IDLE: OrderAlertStart = { pending: 0, latestAt: null };

/** The session ended: the route answered with the login page. */
class SignedOutError extends Error {}

async function fetchAlerts(
  since: string | null,
  signal: AbortSignal,
): Promise<OrderAlerts> {
  const params = since ? `?${new URLSearchParams({ since })}` : "";
  const res = await fetch(`/admin/orders/alerts${params}`, { signal });
  // A signed-out session is redirected to the login page (HTML).
  if (!res.headers.get("content-type")?.includes("json")) {
    throw new SignedOutError();
  }
  if (!res.ok) throw new Error(`Order alerts failed (${res.status})`);
  return res.json();
}

/**
 * True while this tab holds the alert lock. With several panel tabs open,
 * only one chimes and shows computer notifications; the next takes over
 * when it closes.
 */
function useLeaderTab() {
  const leader = useRef(false);
  useEffect(() => {
    if (!navigator.locks) {
      leader.current = true;
      return;
    }
    const stop = new AbortController();
    navigator.locks
      .request(
        LEADER_LOCK,
        { signal: stop.signal },
        () =>
          new Promise<void>((release) => {
            leader.current = true;
            stop.signal.addEventListener("abort", () => release());
          }),
      )
      .catch(() => {});
    return () => {
      leader.current = false;
      stop.abort();
    };
  }, []);
  return leader;
}

/**
 * Checks for new orders every few seconds, also in a background tab, and
 * calls `onNew` once per new order batch (`leader`: this tab chimes). Starts
 * from the server's newest order, so orders already there never alert.
 * Returns the live count of new (pending) orders for the menu badge. Idle
 * with `initial` null (roles without orders).
 */
export function useOrderAlerts(
  initial: OrderAlertStart | null,
  onNew: (orders: OrderAlertRow[], leader: boolean) => void,
): number {
  const start = initial ?? IDLE;
  const queryClient = useQueryClient();
  const since = useRef(start.latestAt);
  const seen = useRef(new Set<string>());
  const handler = useRef(onNew);
  const leader = useLeaderTab();

  useEffect(() => {
    handler.current = onNew;
  });

  const { data } = useQuery({
    queryKey: orderKeys.alerts(),
    queryFn: ({ signal }) => fetchAlerts(since.current, signal),
    initialData: { ...start, orders: [] },
    enabled: initial !== null,
    staleTime: POLL_MS,
    refetchInterval: (query) =>
      query.state.error instanceof SignedOutError ? false : POLL_MS,
    refetchIntervalInBackground: true,
    retry: (count, error) => !(error instanceof SignedOutError) && count < 2,
  });

  useEffect(() => {
    if (data.latestAt) since.current = data.latestAt;
    const fresh = unseenOrders(seen.current, data.orders);
    if (fresh.length) handler.current(fresh, leader.current);
  }, [data, leader]);

  // A page refresh brings a newer count (e.g. after confirming an order).
  useEffect(() => {
    queryClient.setQueryData<OrderAlerts>(orderKeys.alerts(), (prev) =>
      prev ? { ...prev, pending: start.pending } : prev,
    );
  }, [queryClient, start.pending]);

  return data.pending;
}
