import "server-only";

import { cookies } from "next/headers";

import type { DeliveryMethod, PaymentMethod } from "@/config";
import { documentUrl } from "@/lib/invoice-token";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/** httpOnly cookie set by `placeOrder`: the id of this browser's last order. */
export const LAST_ORDER_COOKIE = "ayad_last_order";

/**
 * What the success page shows, to the browser that placed the order only.
 * Name, city and district go into the WhatsApp message to the shop; the
 * street address and phone are never sent to the page.
 */
export type OrderSummary = {
  code: string;
  name: string;
  city: string;
  district: string;
  paymentMethod: PaymentMethod;
  deliveryMethod: DeliveryMethod;
  hasSlip: boolean;
  subtotal: number;
  /** What offers took off the subtotal. */
  discount: number;
  deliveryFee: number;
  /** Cash on Delivery handling charges; 0 when none. */
  handlingFee: number;
  total: number;
  items: {
    name: string;
    label: string;
    quantity: number;
    price: number;
    slug: string | null;
  }[];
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
      `code, customer_name, city, district, payment_method, delivery_method,
       payment_slip_path, subtotal_lkr, discount_lkr, delivery_fee_lkr,
       handling_fee_lkr, total_lkr,
       order_items (product_name, product_slug, variant_label, quantity, unit_price_lkr)`,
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
    name: data.customer_name,
    city: data.city,
    district: data.district,
    paymentMethod: data.payment_method,
    deliveryMethod: data.delivery_method,
    hasSlip: data.payment_slip_path !== null,
    subtotal: data.subtotal_lkr,
    discount: data.discount_lkr,
    deliveryFee: data.delivery_fee_lkr,
    handlingFee: data.handling_fee_lkr,
    total: data.total_lkr,
    items: data.order_items.map((i) => ({
      name: i.product_name,
      label: i.variant_label,
      quantity: i.quantity,
      price: i.unit_price_lkr,
      slug: i.product_slug,
    })),
    invoiceUrl: documentUrl(orderId, "invoice"),
  };
}
