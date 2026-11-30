import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import type { TrackedOrder } from "./schemas";

/**
 * The order with this code and phone, or null. Not cached: the status is
 * live. Selects only what Track Order may show (never address or contact).
 */
export async function findTrackedOrder(
  code: string,
  phoneE164: string,
): Promise<TrackedOrder | null> {
  const { data, error } = await createSupabaseAdminClient()
    .from("orders")
    .select(
      `code, status, payment_status, payment_method, city, total_lkr, created_at,
       order_items (product_name, variant_label, quantity),
       order_events (status, created_at)`,
    )
    .eq("code", code)
    .eq("phone_e164", phoneE164)
    .order("created_at", { referencedTable: "order_events" })
    .maybeSingle();
  if (error) throw new Error(`Track lookup failed: ${error.code}`);
  if (!data) return null;

  return {
    code: data.code,
    status: data.status,
    paymentStatus: data.payment_status,
    paymentMethod: data.payment_method,
    city: data.city,
    total: data.total_lkr,
    placedAt: data.created_at,
    items: data.order_items.map((i) => ({
      name: i.product_name,
      label: i.variant_label,
      quantity: i.quantity,
    })),
    events: data.order_events.map((e) => ({
      status: e.status,
      at: e.created_at,
    })),
  };
}
