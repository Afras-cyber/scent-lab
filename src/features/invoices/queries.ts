import "server-only";

import {
  commerceConfig,
  type DeliveryMethod,
  type PaymentMethod,
  siteConfig,
} from "@/config";
import type { OrderStatus } from "@/features/orders/status";
import type { DocumentKind } from "@/lib/invoice-token";
import { orderNumber } from "@/lib/order-code";
import { maskLkPhone } from "@/lib/phone";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/** Where the order stands with money, as the document shows it. */
export type PaymentState = "paid" | "partial" | "unpaid" | "cod" | "refunded";

/**
 * What an invoice or receipt PDF shows. Built from the order on every
 * download, never stored: order_items keep the name and price at order time,
 * so the same order (and the same payments) always gives the same document.
 * No street address or full phone, as Track Order hands these links to anyone
 * with Order ID + phone.
 */
export type OrderDocument = {
  kind: DocumentKind;
  /** INV-10482 / RCT-10482 */
  number: string;
  /** Order date for an invoice, last payment date for a receipt. */
  issuedAt: string;
  orderCode: string;
  orderedAt: string;
  status: OrderStatus;
  /** When the order was marked delivered; null before that. */
  deliveredAt: string | null;
  customer: { name: string; phone: string; city: string; district: string };
  items: {
    name: string;
    label: string;
    quantity: number;
    /** Before offers; equals unitPrice when no offer applied. */
    listPrice: number;
    /** What the customer pays per unit. */
    unitPrice: number;
    lineTotal: number;
    offerTitle: string | null;
  }[];
  /** Items at list prices, before offers. */
  listSubtotal: number;
  /** Offer savings, already taken off the subtotal. */
  discount: number;
  /** Items after offers. */
  subtotal: number;
  deliveryFee: number;
  /** Cash on Delivery handling charges; 0 when none. */
  handlingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  deliveryMethod: DeliveryMethod;
  /** Recorded payments, oldest first. */
  payments: { at: string; method: PaymentMethod; amount: number }[];
  amountPaid: number;
  /** What is still owed; never below 0. */
  balance: number;
  paymentState: PaymentState;
  /** Track Order with this Order ID filled in (the QR code). */
  trackUrl: string;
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

function paymentState(
  status: string,
  method: PaymentMethod,
  paid: number,
): PaymentState {
  if (status === "paid") return "paid";
  if (status === "refunded") return "refunded";
  if (paid > 0) return "partial";
  return method === "cod" ? "cod" : "unpaid";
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
       order_items (product_name, variant_label, quantity, unit_price_lkr, list_price_lkr, offer_title, line_total_lkr),
       payments (method, amount_lkr, received_at),
       order_events (status, created_at)`,
    )
    .eq("id", orderId)
    .order("product_name", { referencedTable: "order_items" })
    .order("received_at", { referencedTable: "payments" })
    .order("created_at", { referencedTable: "order_events" })
    .maybeSingle();
  if (error) throw new Error(`Document lookup failed: ${error.code}`);
  if (!data || !availableDocuments(data)[kind]) return null;

  const payments = data.payments.map((p) => ({
    at: p.received_at,
    method: p.method,
    amount: p.amount_lkr,
  }));
  const lastPaidAt = payments.at(-1)?.at;
  if (kind === "receipt" && !lastPaidAt) return null;
  const amountPaid = payments.reduce((sum, p) => sum + p.amount, 0);

  const prefix =
    kind === "invoice"
      ? commerceConfig.invoicePrefix
      : commerceConfig.receiptPrefix;

  return {
    kind,
    number: `${prefix}-${orderNumber(data.code)}`,
    issuedAt: kind === "receipt" && lastPaidAt ? lastPaidAt : data.created_at,
    orderCode: data.code,
    orderedAt: data.created_at,
    status: data.status,
    deliveredAt:
      data.order_events.findLast((e) => e.status === "delivered")?.created_at ??
      null,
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
      // Orders from before offers have no list price.
      listPrice: Math.max(i.list_price_lkr ?? 0, i.unit_price_lkr),
      unitPrice: i.unit_price_lkr,
      // Generated column; never null for a stored row.
      lineTotal: i.line_total_lkr ?? i.unit_price_lkr * i.quantity,
      offerTitle: i.offer_title,
    })),
    listSubtotal: data.subtotal_lkr + data.discount_lkr,
    discount: data.discount_lkr,
    subtotal: data.subtotal_lkr,
    deliveryFee: data.delivery_fee_lkr,
    handlingFee: data.handling_fee_lkr,
    total: data.total_lkr,
    paymentMethod: data.payment_method,
    deliveryMethod: data.delivery_method,
    payments,
    amountPaid,
    balance:
      data.payment_status === "paid"
        ? 0
        : Math.max(0, data.total_lkr - amountPaid),
    paymentState: paymentState(
      data.payment_status,
      data.payment_method,
      amountPaid,
    ),
    trackUrl: `${siteConfig.url}/track-order?code=${encodeURIComponent(data.code)}`,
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
