"use server";

import { headers } from "next/headers";

import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { verifyReview } from "@/lib/review-token";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  SUBMIT_REVIEW_ERRORS,
  submitReviewSchema,
  type SubmitReviewError,
  type SubmitReviewInput,
  type SubmitReviewResult,
} from "./schemas";

/**
 * A customer's review from Track Order. The signed token proves they looked
 * the order up with its phone number; `submit_review` checks the order was
 * delivered and has that product, once per product. Reviews wait for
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
