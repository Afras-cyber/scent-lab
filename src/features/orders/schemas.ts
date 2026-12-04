import { z } from "zod";

import { paymentMethodSchema } from "@/config/schema";

import { ORDER_STATUSES, PAYMENT_STATUSES } from "./status";

// Admin order list filters, from the URL (?status=&payment=&q=&page=).
// Anything unexpected falls back to "no filter" instead of an error.
export const orderListParamsSchema = z.object({
  status: z.enum(ORDER_STATUSES).optional().catch(undefined),
  payment: z.enum(PAYMENT_STATUSES).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type OrderListParams = z.infer<typeof orderListParamsSchema>;

/** First value of each search param, as the page receives them. */
export function parseOrderListParams(
  raw: Record<string, string | string[] | undefined>,
): OrderListParams {
  const first = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;
  return orderListParamsSchema.parse({
    status: first(raw.status),
    payment: first(raw.payment),
    q: first(raw.q) || undefined,
    page: first(raw.page),
  });
}

// Same schemas for the forms on the order page and the server actions.

export const updateStatusSchema = z.object({
  orderId: z.uuid(),
  from: z.enum(ORDER_STATUSES),
  to: z.enum(ORDER_STATUSES, { error: "Choose a status" }),
  note: z.string().trim().max(300, "Use at most 300 characters"),
});

export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;

export const recordPaymentSchema = z.object({
  orderId: z.uuid(),
  amount: z
    .number({ error: "Enter the amount received" })
    .int("Whole rupees only")
    .min(1, "Enter the amount received"),
  // Every method, not just the ones checkout offers: staff also record cash.
  method: paymentMethodSchema,
  reference: z.string().trim().max(100, "Use at most 100 characters"),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;

export const ORDER_ACTION_ERRORS = [
  "INVALID_INPUT",
  "ORDER_NOT_FOUND",
  "STATUS_CHANGED",
  "INVALID_TRANSITION",
  "ORDER_CANCELLED",
  "AMOUNT_EXCEEDS_BALANCE",
  "SERVER_ERROR",
] as const;
export type OrderActionError = (typeof ORDER_ACTION_ERRORS)[number];

export type OrderActionResult =
  { ok: true } | { ok: false; error: OrderActionError };
