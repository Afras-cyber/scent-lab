import "server-only";

import { requireAdmin } from "@/lib/auth/guards";
import { isoToColomboInput } from "@/lib/colombo-time";
import { resolveImagePath } from "@/lib/images";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  REVIEW_STATUSES,
  SHOP_REVIEW,
  type ReviewListParams,
  type ReviewStatus,
  type WhatsappReviewFormValues,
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
  source: "website" | "whatsapp";
  hasAudio: boolean;
  hasImage: boolean;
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
       created_at, moderated_at, source, audio_path, image_path,
       products (name, slug), orders (code),
       moderator:admin_users!reviews_moderated_by_fkey (name)`,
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
      source: r.source === "whatsapp" ? "whatsapp" : "website",
      hasAudio: !!r.audio_path,
      hasImage: !!r.image_path,
      product: r.products,
      orderCode: r.orders?.code ?? null,
      moderatedBy: r.moderator?.name ?? null,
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

/** Every product for the "Add review" picker, archived ones last. */
export async function getReviewProducts(): Promise<
  { id: string; name: string; isActive: boolean }[]
> {
  await requireAdmin("reviews");
  const { data, error } = await createSupabaseAdminClient()
    .from("products")
    .select("id, name, is_active")
    .order("is_active", { ascending: false })
    .order("name");
  if (error) throw new Error(`Review products failed: ${error.code}`);
  return data.map((p) => ({ id: p.id, name: p.name, isActive: p.is_active }));
}

export type AdminWhatsappReview = {
  id: string;
  values: WhatsappReviewFormValues;
  image: string | null;
  audio: { src: string; seconds: number } | null;
};

/** A review staff added from WhatsApp, for its edit page. Website reviews: null. */
export async function getWhatsappReview(
  id: string,
): Promise<AdminWhatsappReview | null> {
  await requireAdmin("reviews");
  const { data, error } = await createSupabaseAdminClient()
    .from("reviews")
    .select(
      `id, product_id, customer_name, location, rating, body, created_at,
       image_path, audio_path, audio_seconds, orders (code)`,
    )
    .eq("id", id)
    .eq("source", "whatsapp")
    .maybeSingle();
  if (error) throw new Error(`Review lookup failed: ${error.code}`);
  if (!data) return null;
  return {
    id: data.id,
    values: {
      productId: data.product_id ?? SHOP_REVIEW,
      customerName: data.customer_name,
      location: data.location ?? "",
      rating: data.rating,
      body: data.body,
      receivedOn: isoToColomboInput(data.created_at).slice(0, 10),
      orderCode: data.orders?.code ?? "",
      // Saved with media only after staff confirmed it.
      consent: !!(data.image_path || data.audio_path),
    },
    image: data.image_path
      ? resolveImagePath(data.image_path, "reviews")
      : null,
    audio:
      data.audio_path && data.audio_seconds
        ? {
            src: resolveImagePath(data.audio_path, "reviews"),
            seconds: data.audio_seconds,
          }
        : null,
  };
}
