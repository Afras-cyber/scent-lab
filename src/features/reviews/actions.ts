"use server";

import { headers } from "next/headers";

import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { verifyReviewLink } from "@/lib/review-link-token";
import { verifyReview } from "@/lib/review-token";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  shopCardKey,
  SUBMIT_REVIEW_ERRORS,
  submitLinkReviewsSchema,
  submitReviewSchema,
  type SubmitLinkReviewsInput,
  type SubmitLinkReviewsResult,
  type SubmitReviewError,
  type SubmitReviewInput,
  type SubmitReviewResult,
} from "./schemas";

/**
 * A customer's review from Track Order. The signed token proves they looked
 * the order up with its phone number; `submit_review` checks the order was
 * dispatched or delivered and has that product, once per product. Reviews wait for
 * moderation, so nothing public changes here.
 */
export async function submitReview(
  input: SubmitReviewInput,
): Promise<SubmitReviewResult> {
  const ip = getClientIp(await headers());
  if (!(await rateLimit("review", ip)).ok) {
    return { ok: false, error: "RATE_LIMITED" };
  }

  const parsed = submitReviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const values = parsed.data;
  const token = verifyReview(values.token);
  if (!token.ok) return { ok: false, error: "LINK_EXPIRED" };

  const { error } = await createSupabaseAdminClient().rpc("submit_review", {
    p_order_id: token.orderId,
    p_product_id: token.productId,
    p_customer_name: values.name,
    p_rating: values.rating,
    p_body: values.body,
    p_title: values.title || undefined,
    p_location: values.location || undefined,
  });
  if (error) {
    const code: SubmitReviewError =
      SUBMIT_REVIEW_ERRORS.find((c) => c === error.message) ?? "SERVER_ERROR";
    // Only the error code: never the review text.
    if (code === "SERVER_ERROR")
      console.error("submit_review failed", error.code);
    return { ok: false, error: code };
  }
  return { ok: true };
}

/**
 * Reviews from the WhatsApp review link: one per rated card, the shop card as
 * a shop review (`p_product_id` null). The signed link stands in for Order
 * ID + phone; `submit_review` checks the status and the products, card by card,
 * so one refused card doesn't lose the others. All wait for moderation.
 */
export async function submitLinkReviews(
  input: SubmitLinkReviewsInput,
): Promise<SubmitLinkReviewsResult> {
  const ip = getClientIp(await headers());
  if (!(await rateLimit("review", ip)).ok) {
    return { ok: false, error: "RATE_LIMITED" };
  }

  const parsed = submitLinkReviewsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const { token, name, location, cards } = parsed.data;
  const link = verifyReviewLink(token);
  if (!link.ok) return { ok: false, error: "LINK_EXPIRED" };

  const supabase = createSupabaseAdminClient();
  const done: string[] = [];
  const failed: Record<string, SubmitReviewError> = {};
  for (const card of cards) {
    const key = card.productId ?? shopCardKey;
    if (done.includes(key) || key in failed) continue;
    const { error } = await supabase.rpc("submit_review", {
      p_order_id: link.orderId,
      // null is a shop review; the generated type doesn't know it may be null.
      p_product_id: card.productId as string,
      p_customer_name: name,
      p_rating: card.rating,
      p_body: card.body,
      p_location: location || undefined,
    });
    const code: SubmitReviewError | null = error
      ? (SUBMIT_REVIEW_ERRORS.find((c) => c === error.message) ??
        "SERVER_ERROR")
      : null;
    if (!code || code === "ALREADY_REVIEWED") done.push(key);
    else {
      if (code === "SERVER_ERROR")
        console.error("submit_review failed", error?.code);
      failed[key] = code;
    }
  }
  return { ok: true, done, failed };
}
