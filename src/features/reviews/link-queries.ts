import "server-only";

import { isReviewable } from "@/features/orders/status";
import { resolveImagePath } from "@/lib/images";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type ReviewLinkItem = {
  productId: string;
  name: string;
  image: string;
  reviewed: boolean;
};

export type ReviewLinkOrder = {
  code: string;
  /** First name only, to greet and prefill the form. */
  firstName: string;
  /** Dispatched or delivered: the link may take reviews. */
  reviewable: boolean;
  items: ReviewLinkItem[];
  shopReviewed: boolean;
};

/**
 * What the review page may show for an order from a signed link: code, first
 * name, its products and which are already reviewed. Never the phone,
 * address or prices. Not cached: reviews change as the customer sends them.
 */
export async function getReviewLinkOrder(
  orderId: string,
): Promise<ReviewLinkOrder | null> {
  const { data, error } = await createSupabaseAdminClient()
    .from("orders")
    .select(
      `code, status, customer_name,
       order_items (product_name, product_variants (product_id,
         products (product_images (path, sort_order)))),
       reviews (product_id)`,
    )
    .eq("id", orderId)
    .maybeSingle();
  if (error) throw new Error(`Review link lookup failed: ${error.code}`);
  if (!data) return null;

  const reviewed = new Set(data.reviews.map((r) => r.product_id));
  // A product bought in two sizes is reviewed once.
  const items: ReviewLinkItem[] = [];
  for (const item of data.order_items) {
    const variant = item.product_variants;
    if (!variant || items.some((i) => i.productId === variant.product_id)) {
      continue;
    }
    const photo = [...(variant.products?.product_images ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order,
    )[0];
    items.push({
      productId: variant.product_id,
      name: item.product_name,
      image: resolveImagePath(photo?.path),
      reviewed: reviewed.has(variant.product_id),
    });
  }

  return {
    code: data.code,
    firstName: data.customer_name.trim().split(/\s+/)[0] ?? "",
    reviewable: isReviewable(data.status),
    items,
    shopReviewed: reviewed.has(null),
  };
}
