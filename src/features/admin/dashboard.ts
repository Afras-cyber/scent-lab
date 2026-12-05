import "server-only";

import { commerceConfig } from "@/config";
import type { OrderStatus, PaymentStatus } from "@/features/orders/status";
import { requireAdmin } from "@/lib/auth/guards";
import { canAccess } from "@/lib/auth/permissions";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database.types";

export type DashboardStats = {
  pendingOrders: number;
  awaitingPayment: number;
  ordersToday: number;
  pendingReviews: number;
};

const COLOMBO_OFFSET_MS = 5.5 * 60 * 60 * 1000; // UTC+5:30, no daylight saving

/** The hour (0–23) in Sri Lanka, for the greeting. */
export function colomboHour(now = Date.now()): number {
  return new Date(now + COLOMBO_OFFSET_MS).getUTCHours();
}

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

export type DashboardOrder = {
  id: string;
  code: string;
  customerName: string;
  total: number;
  paymentMethod: Database["public"]["Enums"]["payment_method"];
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  placedAt: string;
  /** The bank slip uploaded at checkout, if any. */
  slip: "image" | "pdf" | null;
};

const ORDER_COLUMNS =
  "id, code, customer_name, total_lkr, payment_method, status, payment_status, payment_slip_path, created_at";

type OrderRow = {
  id: string;
  code: string;
  customer_name: string;
  total_lkr: number;
  payment_method: DashboardOrder["paymentMethod"];
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_slip_path: string | null;
  created_at: string;
};

function toOrder(o: OrderRow): DashboardOrder {
  return {
    id: o.id,
    code: o.code,
    customerName: o.customer_name,
    total: o.total_lkr,
    paymentMethod: o.payment_method,
    status: o.status,
    paymentStatus: o.payment_status,
    placedAt: o.created_at,
    slip: !o.payment_slip_path
      ? null
      : o.payment_slip_path.endsWith(".pdf")
        ? "pdf"
        : "image",
  };
}

const LIST_SIZE = 5;

/**
 * "Needs attention": new orders and open orders whose bank transfer waits for
 * a check, newest first. "Recent orders": the latest of the rest. Live.
 */
export async function getDashboardLists(): Promise<{
  attention: DashboardOrder[];
  recent: DashboardOrder[];
}> {
  await requireAdmin("orders");
  const db = createSupabaseAdminClient();
  const [attention, latest] = await Promise.all([
    db
      .from("orders")
      .select(ORDER_COLUMNS)
      .or(
        "status.eq.pending,and(payment_status.eq.awaiting_verification,status.not.in.(cancelled,returned))",
      )
      .order("created_at", { ascending: false })
      .limit(LIST_SIZE),
    db
      .from("orders")
      .select(ORDER_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(LIST_SIZE * 2),
  ]);
  const failed = [attention, latest].find((r) => r.error);
  if (failed?.error)
    throw new Error(`Dashboard lists failed: ${failed.error.code}`);

  const shown = new Set(attention.data?.map((o) => o.id));
  return {
    attention: (attention.data ?? []).map(toOrder),
    recent: (latest.data ?? [])
      .filter((o) => !shown.has(o.id))
      .slice(0, LIST_SIZE)
      .map(toOrder),
  };
}

export type TodaySummary = {
  /** Today's order totals, leaving out cancelled and returned orders. */
  revenue: number;
  /** Still to be paid on open orders (total minus payments recorded). */
  pendingPayments: number;
  /** Active sizes under the low stock threshold, sold out included; null without catalog access. */
  lowStock: number | null;
};

/** The "Today" panel. Live. */
export async function getTodaySummary(): Promise<TodaySummary> {
  const admin = await requireAdmin("orders");
  const db = createSupabaseAdminClient();
  const withCatalog = canAccess(admin.role, "catalog");

  const [today, unpaid, stock] = await Promise.all([
    db
      .from("orders")
      .select("total_lkr")
      .gte("created_at", startOfTodayColombo())
      .not("status", "in", "(cancelled,returned)"),
    db
      .from("orders")
      .select("total_lkr, payments (amount_lkr)")
      .in("payment_status", ["unpaid", "awaiting_verification"])
      .not("status", "in", "(cancelled,returned)"),
    withCatalog
      ? db
          .from("product_variants")
          .select("id, products!inner (is_active)", {
            count: "exact",
            head: true,
          })
          .eq("is_active", true)
          .eq("products.is_active", true)
          .lt("stock", commerceConfig.lowStockThreshold)
      : null,
  ]);
  const failed = [today, unpaid, stock].find((r) => r?.error);
  if (failed?.error)
    throw new Error(`Today summary failed: ${failed.error.code}`);

  return {
    revenue: (today.data ?? []).reduce((sum, o) => sum + o.total_lkr, 0),
    pendingPayments: (unpaid.data ?? []).reduce((sum, o) => {
      const paid = o.payments.reduce((p, x) => p + x.amount_lkr, 0);
      return sum + Math.max(0, o.total_lkr - paid);
    }, 0),
    lowStock: stock ? (stock.count ?? 0) : null,
  };
}
