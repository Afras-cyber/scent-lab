"use server";

import { refresh, updateTag } from "next/cache";

import { CATALOG_TAGS } from "@/features/catalog/queries";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  moderateReviewSchema,
  type ModerateReviewInput,
  type ReviewActionResult,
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
    .select("id");
  if (error) {
    console.error("Review delete failed", error.code);
    return { ok: false, error: "SERVER_ERROR" };
  }
  if (!data.length) return { ok: false, error: "NOT_FOUND" };

  revalidateReviews();
  refresh();
  return { ok: true };
}
