import "server-only";

import type { ProductType } from "@/config/schema";
import { wasPrice } from "@/features/offers/pricing";
import { resolveImagePath } from "@/lib/images";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { CartItem } from "./types";

type VariantRow = {
  id: string;
  label: string;
  price_lkr: number;
  compare_at_lkr: number | null;
  stock: number;
  products: {
    slug: string;
    name: string;
    product_type: ProductType;
    product_images: { path: string; alt: string | null; sort_order: number }[];
    product_notes: { sort_order: number; notes: { name: string } | null }[];
  } | null;
};

const bySortOrder = (a: { sort_order: number }, b: { sort_order: number }) =>
  a.sort_order - b.sort_order;

/**
 * Cart lines with live price and stock. Not cached: the drawer must show
 * current stock, and prices come from `offer_prices`, the function
 * `create_order` charges with, so the cart and the order agree to the second.
 * RLS hides inactive variants and products, so those simply drop out and the
 * drawer marks them unavailable.
 */
export async function getCartItems(variantIds: string[]): Promise<CartItem[]> {
  const db = createSupabaseServerClient();
  const [variants, prices] = await Promise.all([
    db
      .from("product_variants")
      .select(
        `id, label, price_lkr, compare_at_lkr, stock,
         products!inner (slug, name, product_type,
           product_images (path, alt, sort_order),
           product_notes (sort_order, notes (name)))`,
      )
      .in("id", variantIds)
      .overrideTypes<VariantRow[], { merge: false }>(),
    db.rpc("offer_prices", { p_variant_ids: variantIds }),
  ]);
  if (variants.error)
    throw new Error(`getCartItems: ${variants.error.message}`);
  if (prices.error) throw new Error(`getCartItems: ${prices.error.message}`);
  const priceOf = new Map(prices.data.map((p) => [p.variant_id, p]));

  return variants.data.flatMap((row) => {
    const product = row.products;
    const live = priceOf.get(row.id);
    if (!product || !live) return [];
    const image = [...product.product_images].sort(bySortOrder)[0];
    return {
      variantId: row.id,
      label: row.label,
      price: live.price_lkr,
      compareAt: live.offer_id
        ? wasPrice(live.list_price_lkr, row.compare_at_lkr, live.price_lkr)
        : row.compare_at_lkr,
      listPrice: live.list_price_lkr,
      offerTitle: live.offer_title,
      stock: row.stock,
      product: {
        slug: product.slug,
        name: product.name,
        type: product.product_type,
        image: {
          src: resolveImagePath(image?.path),
          alt: image?.alt ?? product.name,
        },
        notes: [...product.product_notes]
          .sort(bySortOrder)
          .flatMap((n) => (n.notes ? n.notes.name : []))
          .slice(0, 3),
      },
    };
  });
}
