"use server";

import { refresh, revalidateTag } from "next/cache";
import { z } from "zod";

import { CATALOG_TAGS } from "@/features/catalog/queries";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  ORDER_ACTION_ERRORS,
  recordPaymentSchema,
  updateStatusSchema,
  type OrderActionError,
  type OrderActionResult,
  type RecordPaymentInput,
  type UpdateStatusInput,
} from "./schemas";

function toActionError(
  action: string,
  error: { code: string; message: string },
): OrderActionResult {
  const code: OrderActionError =
    ORDER_ACTION_ERRORS.find((c) => c === error.message) ?? "SERVER_ERROR";
  // Only the error code: never the order's contents.
  if (code === "SERVER_ERROR") console.error(`${action} failed`, error.code);
  return { ok: false, error: code };
}

/**
 * Moves an order to another status and adds a timeline event (Track Order
 * shows it). `update_order_status` checks the move and that nobody changed
 * the order since the page loaded; cancelling puts the stock back.
 */
export async function updateOrderStatus(
  input: UpdateStatusInput,
): Promise<OrderActionResult> {
  const admin = await requireAdmin("orders");
  const parsed = updateStatusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const { orderId, from, to, note } = parsed.data;

  const { error } = await createSupabaseAdminClient().rpc(
    "update_order_status",
    {
      p_order_id: orderId,
      p_from: from,
      p_to: to,
      p_changed_by: admin.id,
      p_note: note || undefined,
    },
  );
  if (error) return toActionError("update_order_status", error);

  // Stock is back on sale, so sold-out states must refresh.
  if (to === "cancelled") revalidateTag(CATALOG_TAGS.products, "max");
  refresh();
  return { ok: true };
}

/**
 * Records a bank transfer or COD cash received. The order turns paid once
 * payments cover the total; `record_payment` refuses more than the balance.
 */
export async function recordPayment(
  input: RecordPaymentInput,
): Promise<OrderActionResult> {
  const admin = await requireAdmin("orders");
  const parsed = recordPaymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const { orderId, amount, method, reference } = parsed.data;

  const db = createSupabaseAdminClient();
  // A bank transfer points at the slip the customer uploaded at checkout.
  let slipPath: string | undefined;
  if (method === "bank_transfer") {
    const { data, error } = await db
      .from("orders")
      .select("payment_slip_path")
      .eq("id", orderId)
      .maybeSingle();
    if (error) return toActionError("record_payment", error);
    slipPath = data?.payment_slip_path ?? undefined;
  }

  const { error } = await db.rpc("record_payment", {
    p_order_id: orderId,
    p_amount_lkr: amount,
    p_method: method,
    p_recorded_by: admin.id,
    p_reference: reference || undefined,
    p_slip_path: slipPath,
  });
  if (error) return toActionError("record_payment", error);

  refresh();
  return { ok: true };
}

/**
 * Notes that staff opened WhatsApp with the review link, so the order page
 * stops showing the "Ask for review" banner. Sending again updates the time.
 * Only dispatched and delivered orders can be asked.
 */
export async function markReviewRequested(
  orderId: string,
): Promise<OrderActionResult> {
  const admin = await requireAdmin("orders");
  const parsed = z.uuid().safeParse(orderId);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };

  const { data, error } = await createSupabaseAdminClient()
    .from("orders")
    .update({
      review_requested_at: new Date().toISOString(),
      review_requested_by: admin.id,
    })
    .eq("id", parsed.data)
    .in("status", ["dispatched", "delivered"])
    .select("id");
  if (error) return toActionError("mark_review_requested", error);
  if (data.length === 0) return { ok: false, error: "ORDER_NOT_FOUND" };

  refresh();
  return { ok: true };
}
