import "server-only";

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
    product_images: { path: string; alt: string | null; sort_order: number }[];
    product_notes: { sort_order: number; notes: { name: string } | null }[];
  } | null;
};

const bySortOrder = (a: { sort_order: number }, b: { sort_order: number }) =>
  a.sort_order - b.sort_order;

/**
 * Cart lines with live price and stock. Not cached: the drawer must show
 * current stock. RLS hides inactive variants and products, so those simply
 * drop out and the drawer marks them unavailable.
 */
export async function getCartItems(variantIds: string[]): Promise<CartItem[]> {
  const { data, error } = await createSupabaseServerClient()
    .from("product_variants")
    .select(
      `id, label, price_lkr, compare_at_lkr, stock,
       products!inner (slug, name,
         product_images (path, alt, sort_order),
         product_notes (sort_order, notes (name)))`,
    )
    .in("id", variantIds)
    .overrideTypes<VariantRow[], { merge: false }>();
  if (error) throw new Error(`getCartItems: ${error.message}`);

  return data.flatMap((row) => {
    const product = row.products;
    if (!product) return [];
    const image = [...product.product_images].sort(bySortOrder)[0];
    return {
      variantId: row.id,
      label: row.label,
      price: row.price_lkr,
      compareAt: row.compare_at_lkr,
      stock: row.stock,
      product: {
        slug: product.slug,
        name: product.name,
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
