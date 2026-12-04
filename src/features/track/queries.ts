import "server-only";

import { availableDocuments } from "@/features/invoices/queries";
import { documentUrl } from "@/lib/invoice-token";
import { reviewToken } from "@/lib/review-token";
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
      `id, code, status, payment_status, payment_method, delivery_method, city, total_lkr, created_at,
       order_items (product_name, variant_label, quantity, product_variants (product_id)),
       order_events (status, created_at),
       reviews (product_id)`,
    )
    .eq("code", code)
    .eq("phone_e164", phoneE164)
    .order("created_at", { referencedTable: "order_events" })
    .maybeSingle();
  if (error) throw new Error(`Track lookup failed: ${error.code}`);
  if (!data) return null;
  const docs = availableDocuments(data);

  // One review per product: a product bought in two sizes is listed once.
  const reviews: TrackedOrder["reviews"] = [];
  if (data.status === "delivered") {
    const reviewed = new Set(data.reviews.map((r) => r.product_id));
    const seen = new Set<string>();
    for (const item of data.order_items) {
      const productId = item.product_variants?.product_id;
      if (!productId || seen.has(productId)) continue;
      seen.add(productId);
      reviews.push({
        product: item.product_name,
        token: reviewed.has(productId) ? null : reviewToken(data.id, productId),
      });
    }
  }

  return {
    code: data.code,
    status: data.status,
    paymentStatus: data.payment_status,
    paymentMethod: data.payment_method,
    deliveryMethod: data.delivery_method,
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
    reviews,
    // Fresh 14-day links on every lookup.
    documents: {
      invoice: docs.invoice ? documentUrl(data.id, "invoice") : null,
      receipt: docs.receipt ? documentUrl(data.id, "receipt") : null,
    },
  };
}
