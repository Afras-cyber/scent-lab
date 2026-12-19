"use server";

import { revalidateTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { after } from "next/server";

import { commerceConfig } from "@/config";
import { CATALOG_TAGS } from "@/features/catalog/queries";
import { notifyNewOrder } from "@/features/push/send";
import { toWebp } from "@/lib/image-processing";
import { normalizeLkPhone } from "@/lib/phone";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { sniffSlipType } from "@/lib/slip-file";
import { verifyTurnstile } from "@/lib/turnstile";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import { LAST_ORDER_COOKIE } from "./last-order";
import {
  PLACE_ORDER_ERRORS,
  placeOrderSchema,
  type PlaceOrderError,
  type PlaceOrderResult,
} from "./schemas";

const SLIP_BUCKET = "payment-slips";

type CreateOrderResult = {
  order_id: string;
  code: string;
  created: boolean;
};

function toPlaceOrderError(message: string): PlaceOrderError {
  return PLACE_ORDER_ERRORS.find((code) => code === message) ?? "SERVER_ERROR";
}

/** Parses the `data` field (JSON) of the checkout form. */
function readData(formData: FormData): unknown {
  const data = formData.get("data");
  if (typeof data !== "string") return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

/**
 * The slip ready to store: images are turned upright, fitted in 2000 px,
 * converted to WebP and stripped of metadata; PDFs are kept as they are.
 * The type comes from the file's bytes. Null when it isn't a usable slip.
 */
async function prepareSlip(
  file: File,
): Promise<{ data: Buffer; ext: "webp" | "pdf"; contentType: string } | null> {
  if (file.size === 0 || file.size > commerceConfig.slip.maxBytes) return null;
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const type = sniffSlipType(head);
  if (!type) return null;
  if (type === "application/pdf") {
    return {
      data: Buffer.from(await file.arrayBuffer()),
      ext: "pdf",
      contentType: type,
    };
  }
  const image = await toWebp(file, 2000);
  return image && { data: image.data, ext: "webp", contentType: "image/webp" };
}

/**
 * Places an order (spec §11). `formData` holds `data` (the checkout fields as
 * JSON, checked with the shared Zod schema) and `slip` (the bank slip).
 *
 * The slip is stored first, in the private bucket at
 * `slips/<idempotencyKey>/slip.<ext>`, overwriting on retries. Then
 * `create_order` locks the variants, re-prices everything from the database,
 * adds the delivery fee and reduces stock in one transaction; if it refuses,
 * the slip is removed. The idempotency key makes retries return the same order.
 *
 * On success it sets a short-lived cookie with the order id, so the success
 * page can show the order to this browser only (order codes are sequential).
 */
export async function placeOrder(
  formData: FormData,
): Promise<PlaceOrderResult> {
  const ip = getClientIp(await headers());
  const limit = await rateLimit("checkout", ip);
  if (!limit.ok) return { ok: false, error: "RATE_LIMITED" };

  const parsed = placeOrderSchema.safeParse(readData(formData));
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const values = parsed.data;
  if (!(await verifyTurnstile(values.turnstileToken, ip, "checkout"))) {
    return { ok: false, error: "BOT_CHECK_FAILED" };
  }
  const phone = normalizeLkPhone(values.phone);
  const whatsapp = values.whatsappSame
    ? phone
    : normalizeLkPhone(values.whatsapp);
  if (!phone || !whatsapp) return { ok: false, error: "INVALID_INPUT" };

  const db = createSupabaseAdminClient();
  let slipPath: string | undefined;
  if (values.paymentMethod === "bank_transfer") {
    const file = formData.get("slip");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, error: "SLIP_REQUIRED" };
    }
    const slip = await prepareSlip(file);
    if (!slip) return { ok: false, error: "SLIP_INVALID" };

    slipPath = `slips/${values.idempotencyKey.toLowerCase()}/slip.${slip.ext}`;
    const upload = await db.storage
      .from(SLIP_BUCKET)
      .upload(slipPath, slip.data, {
        contentType: slip.contentType,
        upsert: true,
      });
    if (upload.error) {
      console.error("Slip upload failed", upload.error.name);
      return { ok: false, error: "SERVER_ERROR" };
    }
  }

  const { data, error } = await db.rpc("create_order", {
    p_idempotency_key: values.idempotencyKey,
    p_customer_name: values.name,
    p_phone_e164: phone,
    p_whatsapp_e164: whatsapp,
    p_email: values.email || undefined,
    p_address_line: values.address,
    p_city: values.city,
    p_district: values.district,
    p_delivery_method: values.deliveryMethod,
    p_payment_method: values.paymentMethod,
    p_slip_path: slipPath,
    p_items: values.items.map((i) => ({
      variant_id: i.variantId,
      quantity: i.quantity,
    })),
    p_notes: values.notes || undefined,
  });

  if (error) {
    if (slipPath) {
      const { error: removeError } = await db.storage
        .from(SLIP_BUCKET)
        .remove([slipPath]);
      if (removeError) console.error("Slip cleanup failed", removeError.name);
    }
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
  if (order.created) {
    // Stock changed, so "Only 3 left" and sold-out states must refresh.
    revalidateTag(CATALOG_TAGS.products, "max");
    // Staff phones and computers, after the response: never delays or
    // fails the checkout. A retried attempt (created false) sends nothing.
    after(() =>
      notifyNewOrder(order.order_id).catch(() =>
        console.error("notifyNewOrder threw"),
      ),
    );
  }

  (await cookies()).set(LAST_ORDER_COOKIE, order.order_id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/order-success",
    maxAge: 60 * 60 * 24,
  });
  return { ok: true, code: order.code };
}
