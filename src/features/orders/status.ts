import type { Database } from "@/types/database.types";

export type OrderStatus = Database["public"]["Enums"]["order_status"];
export type PaymentStatus = Database["public"]["Enums"]["payment_status"];

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "packed",
  "dispatched",
  "delivered",
  "cancelled",
  "returned",
] as const satisfies readonly OrderStatus[];

export const PAYMENT_STATUSES = [
  "unpaid",
  "awaiting_verification",
  "paid",
  "refunded",
] as const satisfies readonly PaymentStatus[];

const FLOW: readonly OrderStatus[] = [
  "pending",
  "confirmed",
  "packed",
  "dispatched",
  "delivered",
];

/**
 * Where an order can go from `status`, mirroring `update_order_status`:
 * forward along the flow (skipping steps is fine), cancelled until dispatch,
 * returned after it. Cancelled and returned orders are closed.
 */
export function nextStatuses(status: OrderStatus): OrderStatus[] {
  const step = FLOW.indexOf(status);
  if (step === -1) return [];
  const next = FLOW.slice(step + 1);
  if (step < FLOW.indexOf("dispatched")) next.push("cancelled");
  else next.push("returned");
  return next;
}

export function isClosed(status: OrderStatus): boolean {
  return status === "cancelled" || status === "returned";
}

/**
 * Whether the customer may review the order from the "Ask for review" link,
 * mirroring `submit_review`: from dispatch onwards, until it is returned.
 */
export function isReviewable(status: OrderStatus): boolean {
  return status === "dispatched" || status === "delivered";
}
