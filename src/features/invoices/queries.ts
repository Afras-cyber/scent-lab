import "server-only";

import {
  commerceConfig,
  type DeliveryMethod,
  type PaymentMethod,
} from "@/config";
import type { DocumentKind } from "@/lib/invoice-token";
import { orderNumber } from "@/lib/order-code";
import { maskLkPhone } from "@/lib/phone";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * What an invoice or receipt PDF shows. Built from the order on every
 * download, never stored: order_items keep the name and price at order time,
 * so the same order always gives the same document. No street address or
 * full phone, as Track Order hands these links to anyone with Order ID + phone.
 */
export type OrderDocument = {
  kind: DocumentKind;
  /** INV-10482 / RCT-10482 */
  number: string;
  /** Order date for an invoice, last payment date for a receipt. */
  issuedAt: string;
  orderCode: string;
  customer: { name: string; phone: string; city: string; district: string };
  items: {
    name: string;
    label: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  subtotal: number;
  /** Offer savings, already taken off the subtotal. */
  discount: number;
  deliveryFee: number;
  /** Cash on Delivery handling charges; 0 when none. */
  handlingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  deliveryMethod: DeliveryMethod;
  /** Receipts only: what was received. */
  paid: { amount: number; at: string } | null;
};

/** Which documents an order has: no invoice once cancelled, a receipt once paid. */
export function availableDocuments(order: {
  status: string;
  payment_status: string;
}): Record<DocumentKind, boolean> {
  return {
    invoice: order.status !== "cancelled",
    receipt: order.payment_status === "paid",
  };
}

/** The document, or null when the order is missing or doesn't have it (yet). */
export async function getOrderDocument(
  orderId: string,
  kind: DocumentKind,
): Promise<OrderDocument | null> {
  const { data, error } = await createSupabaseAdminClient()
    .from("orders")
    .select(
      `code, customer_name, phone_e164, city, district, payment_method, delivery_method,
       payment_status, status, subtotal_lkr, discount_lkr, delivery_fee_lkr, handling_fee_lkr, total_lkr, created_at,
       order_items (product_name, variant_label, quantity, unit_price_lkr, line_total_lkr),
       payments (amount_lkr, received_at)`,
    )
    .eq("id", orderId)
    .order("product_name", { referencedTable: "order_items" })
    .maybeSingle();
  if (error) throw new Error(`Document lookup failed: ${error.code}`);
  if (!data || !availableDocuments(data)[kind]) return null;

  const paidAt = data.payments
    .map((p) => p.received_at)
    .sort()
    .at(-1);
  const paid =
    kind === "receipt" && paidAt
      ? {
          amount: data.payments.reduce((sum, p) => sum + p.amount_lkr, 0),
          at: paidAt,
        }
      : null;
  if (kind === "receipt" && !paid) return null;

  const prefix =
    kind === "invoice"
      ? commerceConfig.invoicePrefix
      : commerceConfig.receiptPrefix;

  return {
    kind,
    number: `${prefix}-${orderNumber(data.code)}`,
    issuedAt: paid?.at ?? data.created_at,
    orderCode: data.code,
    customer: {
      name: data.customer_name,
      phone: maskLkPhone(data.phone_e164),
      city: data.city,
      district: data.district,
    },
    items: data.order_items.map((i) => ({
      name: i.product_name,
      label: i.variant_label,
      quantity: i.quantity,
      unitPrice: i.unit_price_lkr,
      // Generated column; never null for a stored row.
      lineTotal: i.line_total_lkr ?? i.unit_price_lkr * i.quantity,
    })),
    subtotal: data.subtotal_lkr,
    discount: data.discount_lkr,
    deliveryFee: data.delivery_fee_lkr,
    handlingFee: data.handling_fee_lkr,
    total: data.total_lkr,
    paymentMethod: data.payment_method,
    deliveryMethod: data.delivery_method,
    paid,
  };
}

/** The order code behind an id, for sending an expired link to Track Order. */
export async function getOrderCode(orderId: string): Promise<string | null> {
  const { data } = await createSupabaseAdminClient()
    .from("orders")
    .select("code")
    .eq("id", orderId)
    .maybeSingle();
  return data?.code ?? null;
}
