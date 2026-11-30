"use server";

import { revalidateTag } from "next/cache";
import { cookies, headers } from "next/headers";

import { CATALOG_TAGS } from "@/features/catalog/queries";
import { normalizeLkPhone } from "@/lib/phone";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import { LAST_ORDER_COOKIE } from "./last-order";
import {
  PLACE_ORDER_ERRORS,
  placeOrderSchema,
  type PlaceOrderError,
  type PlaceOrderInput,
  type PlaceOrderResult,
} from "./schemas";

type CreateOrderResult = {
  order_id: string;
  code: string;
  created: boolean;
};

function toPlaceOrderError(message: string): PlaceOrderError {
  return PLACE_ORDER_ERRORS.find((code) => code === message) ?? "SERVER_ERROR";
}

/**
 * Places an order (spec §11). Validates with the shared Zod schema, then
 * `create_order` locks the variants, re-prices everything from the database,
 * adds the delivery fee and reduces stock in one transaction. The
 * idempotency key makes retries return the same order.
 *
 * On success it sets a short-lived cookie with the order id, so the success
 * page can show the order to this browser only (order codes are sequential).
 */
export async function placeOrder(
  input: PlaceOrderInput,
): Promise<PlaceOrderResult> {
  const ip = getClientIp(await headers());
  const limit = await rateLimit("checkout", ip);
  if (!limit.ok) return { ok: false, error: "RATE_LIMITED" };

  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const values = parsed.data;
  if (!(await verifyTurnstile(values.turnstileToken, ip, "checkout"))) {
    return { ok: false, error: "BOT_CHECK_FAILED" };
  }
  const phone = normalizeLkPhone(values.phone);
  if (!phone) return { ok: false, error: "INVALID_INPUT" };

  const { data, error } = await createSupabaseAdminClient().rpc(
    "create_order",
    {
      p_idempotency_key: values.idempotencyKey,
      p_customer_name: values.name,
      p_phone_e164: phone,
      p_address_line: values.address,
      p_city: values.city,
      p_district: values.district,
      p_payment_method: values.paymentMethod,
      p_items: values.items.map((i) => ({
        variant_id: i.variantId,
        quantity: i.quantity,
      })),
      p_notes: values.notes || undefined,
    },
  );

  if (error) {
    const code = toPlaceOrderError(error.message);
    // Only the error code: never the customer's details.
    if (code === "SERVER_ERROR") {
      console.error("create_order failed", error.code, error.message);
    }
    return {
      ok: false,
      error: code,
      variantId: error.details || undefined,
    };
  }

  const order = data as CreateOrderResult;
  // Stock changed, so "Only 3 left" and sold-out states must refresh.
  if (order.created) revalidateTag(CATALOG_TAGS.products, "max");

  (await cookies()).set(LAST_ORDER_COOKIE, order.order_id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/order-success",
    maxAge: 60 * 60 * 24,
  });
  return { ok: true, code: order.code };
}
