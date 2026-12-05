import "server-only";

import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  REVIEW_STATUSES,
  type ReviewListParams,
  type ReviewStatus,
} from "./schemas";

export const REVIEWS_PER_PAGE = 20;

export type AdminReview = {
  id: string;
  status: ReviewStatus;
  rating: number;
  title: string | null;
  body: string;
  customerName: string;
  location: string | null;
  isVerified: boolean;
  createdAt: string;
  product: { name: string; slug: string } | null;
  orderCode: string | null;
  moderatedBy: string | null;
  moderatedAt: string | null;
};

/** One page of reviews with this status: oldest first while pending, else newest first. */
export async function listReviews(
  params: ReviewListParams,
): Promise<{ rows: AdminReview[]; total: number }> {
  await requireAdmin("reviews");
  const from = (params.page - 1) * REVIEWS_PER_PAGE;
  const { data, count, error } = await createSupabaseAdminClient()
    .from("reviews")
    .select(
      `id, status, rating, title, body, customer_name, location, is_verified,
       created_at, moderated_at, products (name, slug), orders (code),
       admin_users (name)`,
      { count: "exact" },
    )
    .eq("status", params.status)
    .order("created_at", { ascending: params.status === "pending" })
    .range(from, from + REVIEWS_PER_PAGE - 1);
  // PostgREST answers a page past the end with 416; show it as empty.
  if (error && error.code !== "PGRST103") {
    throw new Error(`Review list failed: ${error.code}`);
  }

  return {
    total: count ?? 0,
    rows: (data ?? []).map((r) => ({
      id: r.id,
      status: r.status,
      rating: r.rating,
      title: r.title,
      body: r.body,
      customerName: r.customer_name,
      location: r.location,
      isVerified: r.is_verified,
      createdAt: r.created_at,
      product: r.products,
      orderCode: r.orders?.code ?? null,
      moderatedBy: r.admin_users?.name ?? null,
      moderatedAt: r.moderated_at,
    })),
  };
}

/** Counts for the status tabs. */
export async function getReviewCounts(): Promise<Record<ReviewStatus, number>> {
  await requireAdmin("reviews");
  const db = createSupabaseAdminClient();
  const results = await Promise.all(
    REVIEW_STATUSES.map((status) =>
      db
        .from("reviews")
        .select("id", { count: "exact", head: true })
        .eq("status", status),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error)
    throw new Error(`Review counts failed: ${failed.error.code}`);
  return Object.fromEntries(
    REVIEW_STATUSES.map((status, i) => [status, results[i]?.count ?? 0]),
  ) as Record<ReviewStatus, number>;
}

/** Reviews waiting for moderation, for the badge on Reviews in the menu. Live. */
export async function getPendingReviewCount(): Promise<number> {
  await requireAdmin("reviews");
  const { count, error } = await createSupabaseAdminClient()
    .from("reviews")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  if (error) throw new Error(`Pending review count failed: ${error.code}`);
  return count ?? 0;
}
