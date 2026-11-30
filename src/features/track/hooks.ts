"use client";

import { useQuery } from "@tanstack/react-query";

import { trackKeys } from "./keys";
import {
  FINAL_STATUSES,
  type TrackedOrder,
  type TrackRequest,
  type TrackResponse,
} from "./schemas";

const POLL_MS = 30_000;

export async function fetchTrackedOrder(
  body: TrackRequest,
  signal?: AbortSignal,
): Promise<TrackResponse> {
  try {
    const res = await fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal,
    });
    return (await res.json()) as TrackResponse;
  } catch (error) {
    if (signal?.aborted) throw error;
    return { ok: false, error: "SERVER_ERROR" };
  }
}

/**
 * Keeps a found order fresh: refetches every 30 seconds until its status is
 * final. A failed refresh keeps the last data on screen.
 */
export function useTrackedOrder(
  lookup: { code: string; phone: string; order: TrackedOrder } | null,
) {
  return useQuery({
    queryKey: trackKeys.order(lookup?.code ?? "", lookup?.phone ?? ""),
    queryFn: async ({ signal }) => {
      const result = await fetchTrackedOrder(
        { code: lookup!.code, phone: lookup!.phone },
        signal,
      );
      if (!result.ok) throw new Error(result.error);
      return result.order;
    },
    enabled: lookup !== null,
    initialData: lookup?.order,
    staleTime: POLL_MS,
    retry: false,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status && FINAL_STATUSES.includes(status) ? false : POLL_MS;
    },
  });
}
