import "server-only";

import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type DashboardStats = {
  pendingOrders: number;
  awaitingPayment: number;
  ordersToday: number;
  pendingReviews: number;
};

const COLOMBO_OFFSET_MS = 5.5 * 60 * 60 * 1000; // UTC+5:30, no daylight saving

/** Midnight today in Sri Lanka, as an ISO timestamp. */
function startOfTodayColombo(now = Date.now()): string {
  const day = 24 * 60 * 60 * 1000;
  const local = now + COLOMBO_OFFSET_MS;
  return new Date(local - (local % day) - COLOMBO_OFFSET_MS).toISOString();
}

/** Counts for the dashboard cards. Live, not cached. */
export async function getDashboardStats(): Promise<DashboardStats> {
  await requireAdmin();
  const db = createSupabaseAdminClient();
  const count = { count: "exact", head: true } as const;

  const [pending, awaiting, today, reviews] = await Promise.all([
    db.from("orders").select("id", count).eq("status", "pending"),
    db
      .from("orders")
      .select("id", count)
      .eq("payment_status", "awaiting_verification")
      .not("status", "in", "(cancelled,returned)"),
    db
      .from("orders")
      .select("id", count)
      .gte("created_at", startOfTodayColombo()),
    db.from("reviews").select("id", count).eq("status", "pending"),
  ]);
  const failed = [pending, awaiting, today, reviews].find((r) => r.error);
  if (failed?.error)
    throw new Error(`Dashboard stats failed: ${failed.error.code}`);

  return {
    pendingOrders: pending.count ?? 0,
    awaitingPayment: awaiting.count ?? 0,
    ordersToday: today.count ?? 0,
    pendingReviews: reviews.count ?? 0,
  };
}
