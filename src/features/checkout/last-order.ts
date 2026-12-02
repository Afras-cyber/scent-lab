import "server-only";

import { cookies } from "next/headers";

import type { PaymentMethod } from "@/config";
import { documentUrl } from "@/lib/invoice-token";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/** httpOnly cookie set by `placeOrder`: the id of this browser's last order. */
export const LAST_ORDER_COOKIE = "ayad_last_order";

/** What the success page shows. No address, phone or name (spec §12 rules). */
export type OrderSummary = {
  code: string;
  paymentMethod: PaymentMethod;
  subtotal: number;
  deliveryFee: number;
  total: number;
  items: { name: string; label: string; quantity: number; price: number }[];
  /** Signed invoice PDF link. */
  invoiceUrl: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The order behind `code`, but only when this browser placed it: the cookie
 * holds the order's random id, so guessing a sequential code shows nothing.
 */
export async function getLastOrder(code: string): Promise<OrderSummary | null> {
  const orderId = (await cookies()).get(LAST_ORDER_COOKIE)?.value;
  if (!orderId || !UUID.test(orderId)) return null;

  const { data, error } = await createSupabaseAdminClient()
    .from("orders")
    .select(
      `code, payment_method, subtotal_lkr, delivery_fee_lkr, total_lkr,
       order_items (product_name, variant_label, quantity, unit_price_lkr)`,
    )
    .eq("id", orderId)
    .eq("code", code)
    .maybeSingle();
  if (error) {
    console.error("getLastOrder failed", error.code);
    return null;
  }
  if (!data) return null;

  return {
    code: data.code,
    paymentMethod: data.payment_method,
    subtotal: data.subtotal_lkr,
    deliveryFee: data.delivery_fee_lkr,
    total: data.total_lkr,
    items: data.order_items.map((i) => ({
      name: i.product_name,
      label: i.variant_label,
      quantity: i.quantity,
      price: i.unit_price_lkr,
    })),
    invoiceUrl: documentUrl(orderId, "invoice"),
  };
}
