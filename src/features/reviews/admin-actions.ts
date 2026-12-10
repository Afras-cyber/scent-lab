"use server";

import { refresh, updateTag } from "next/cache";

import { CATALOG_TAGS } from "@/features/catalog/queries";
import { requireAdmin } from "@/lib/auth/guards";
import { colomboInputToIso } from "@/lib/colombo-time";
import { toWebp } from "@/lib/image-processing";
import { isUploadableImage } from "@/lib/image-types";
import { normalizeOrderCode } from "@/lib/order-code";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  moderateReviewSchema,
  saveWhatsappReviewSchema,
  type ModerateReviewInput,
  type ReviewActionResult,
  type WhatsappReviewError,
  type WhatsappReviewResult,
} from "./schemas";

// Approved reviews show on the home and product pages, and a trigger keeps
// products.rating_avg / rating_count in step, so both caches expire now:
// staff often check the product page right after publishing.
function revalidateReviews() {
  updateTag(CATALOG_TAGS.reviews);
  updateTag(CATALOG_TAGS.products);
}

/** Publishes a review, or hides it (rejected). Either can be undone. */
export async function moderateReview(
  input: ModerateReviewInput,
): Promise<ReviewActionResult> {
  const admin = await requireAdmin("reviews");
  const parsed = moderateReviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const { id, status } = parsed.data;
  const now = new Date().toISOString();

  const { data, error } = await createSupabaseAdminClient()
    .from("reviews")
    .update({
      status,
      approved_at: status === "approved" ? now : null,
      moderated_by: admin.id,
      moderated_at: now,
    })
    .eq("id", id)
    .select("id");
  if (error) {
    console.error("Review moderation failed", error.code);
    return { ok: false, error: "SERVER_ERROR" };
  }
  if (!data.length) return { ok: false, error: "NOT_FOUND" };

  revalidateReviews();
  refresh();
  return { ok: true };
}

/** Deletes a review for good (spam). Admins only; staff reject instead. */
export async function deleteReview(id: string): Promise<ReviewActionResult> {
  const admin = await requireAdmin("reviews");
  if (admin.role !== "admin") {
    return { ok: false, error: "INVALID_INPUT" };
  }
  const parsed = moderateReviewSchema.shape.id.safeParse(id);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };

  const { data, error } = await createSupabaseAdminClient()
    .from("reviews")
    .delete()
    .eq("id", parsed.data)
    .select("image_path, audio_path");
  if (error) {
    console.error("Review delete failed", error.code);
    return { ok: false, error: "SERVER_ERROR" };
  }
  if (!data.length) return { ok: false, error: "NOT_FOUND" };
  await removeMedia(data[0]!.image_path, data[0]!.audio_path);

  revalidateReviews();
  refresh();
  return { ok: true };
}

// Reviews staff add from WhatsApp. Media lives in the public `reviews`
// bucket as `<reviewId>/<uuid>.(webp|m4a)`.

const MEDIA_BUCKET = "reviews";
// Chat screenshots are tall; this keeps them sharp when opened full size.
const SCREENSHOT_SIZE = 1400;

function reviewError(
  action: string,
  error: { code?: string; name?: string },
): { ok: false; error: WhatsappReviewError } {
  console.error(`${action} failed`, error.code ?? error.name);
  return { ok: false, error: "SERVER_ERROR" };
}

async function removeMedia(...paths: (string | null | undefined)[]) {
  const stored = paths.filter((p): p is string => !!p && !p.startsWith("/"));
  if (!stored.length) return;
  const { error } = await createSupabaseAdminClient()
    .storage.from(MEDIA_BUCKET)
    .remove(stored);
  // Leftover files only cost storage.
  if (error) console.error("Review media cleanup failed", error.name);
}

/**
 * Creates or updates a review received on WhatsApp, published at once.
 * Takes `data` (the form values as JSON) and an optional `screenshot`. With
 * an Order ID it must be a delivered order (and contain the product), which
 * marks the review "Verified order".
 */
export async function saveWhatsappReview(
  formData: FormData,
): Promise<WhatsappReviewResult> {
  const admin = await requireAdmin("reviews");
  let json: unknown;
  try {
    json = JSON.parse(String(formData.get("data")));
  } catch {
    return { ok: false, error: "INVALID_INPUT" };
  }
  const parsed = saveWhatsappReviewSchema.safeParse(json);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const { id: existingId, removeImage, ...v } = parsed.data;
  const productId = v.productId || null;

  const screenshot = formData.get("screenshot");
  const hasScreenshot = screenshot instanceof File && screenshot.size > 0;
  if (hasScreenshot && !isUploadableImage(screenshot)) {
    return { ok: false, error: "IMAGE_INVALID" };
  }

  const db = createSupabaseAdminClient();
  let old: { image_path: string | null; audio_path: string | null } | null =
    null;
  if (existingId) {
    const { data } = await db
      .from("reviews")
      .select("image_path, audio_path")
      .eq("id", existingId)
      .eq("source", "whatsapp")
      .maybeSingle();
    if (!data) return { ok: false, error: "NOT_FOUND" };
    old = data;
  }
  const keepsMedia =
    hasScreenshot || (!removeImage && !!old?.image_path) || !!old?.audio_path;
  if (keepsMedia && !v.consent) return { ok: false, error: "CONSENT_REQUIRED" };

  let orderId: string | null = null;
  if (v.orderCode) {
    const code = normalizeOrderCode(v.orderCode);
    if (!code) return { ok: false, error: "ORDER_NOT_FOUND" };
    const { data: order } = await db
      .from("orders")
      .select("id, status, order_items (product_variants (product_id))")
      .eq("code", code)
      .maybeSingle();
    if (!order) return { ok: false, error: "ORDER_NOT_FOUND" };
    if (order.status !== "delivered") {
      return { ok: false, error: "ORDER_NOT_DELIVERED" };
    }
    if (
      productId &&
      !order.order_items.some(
        (i) => i.product_variants?.product_id === productId,
      )
    ) {
      return { ok: false, error: "PRODUCT_NOT_IN_ORDER" };
    }
    orderId = order.id;
  }

  const id = existingId ?? crypto.randomUUID();
  let imagePath: string | undefined;
  if (hasScreenshot) {
    const image = await toWebp(screenshot, SCREENSHOT_SIZE);
    if (!image) return { ok: false, error: "IMAGE_INVALID" };
    imagePath = `${id}/${crypto.randomUUID()}.webp`;
    const { error } = await db.storage
      .from(MEDIA_BUCKET)
      .upload(imagePath, image.data, {
        contentType: "image/webp",
        upsert: false,
      });
    if (error) return reviewError("Review screenshot upload", error);
  }

  const now = new Date().toISOString();
  const row = {
    product_id: productId,
    order_id: orderId,
    customer_name: v.customerName,
    location: v.location || null,
    rating: v.rating,
    body: v.body,
    is_verified: orderId !== null,
    // Noon on the day it arrived, so the date reads the same everywhere.
    created_at: colomboInputToIso(`${v.receivedOn}T12:00`),
    ...(imagePath
      ? { image_path: imagePath }
      : removeImage
        ? { image_path: null }
        : {}),
  };

  const { error } = existingId
    ? await db.from("reviews").update(row).eq("id", id)
    : await db.from("reviews").insert({
        ...row,
        id,
        source: "whatsapp",
        status: "approved",
        approved_at: now,
        added_by: admin.id,
        moderated_by: admin.id,
        moderated_at: now,
      });
  if (error) {
    await removeMedia(imagePath);
    if (error.code === "23505") return { ok: false, error: "ALREADY_REVIEWED" };
    return reviewError("saveWhatsappReview", error);
  }
  if (imagePath || removeImage) await removeMedia(old?.image_path);

  revalidateReviews();
  refresh();
  return { ok: true, id };
}
