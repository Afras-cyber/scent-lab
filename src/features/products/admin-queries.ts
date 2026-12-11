import "server-only";

import { commerceConfig } from "@/config";
import type { ProductType } from "@/config/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { resolveImagePath } from "@/lib/images";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import type { ProductFormValues, ProductListParams } from "./schemas";

export const PRODUCTS_PER_PAGE = 25;

export type AdminProductRow = {
  id: string;
  slug: string;
  name: string;
  image: string;
  isActive: boolean;
  isFeatured: boolean;
  productType: ProductType;
  variantCount: number;
  minPrice: number | null;
  maxPrice: number | null;
  stock: number;
  /** Active variants at or below zero stock. */
  soldOut: number;
  /** Active variants under the low stock threshold, not sold out. */
  lowStock: number;
};

/** `%`, `_` and `\` match literally in an ilike pattern. */
function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, "\\$&")}%`;
}

/** One page of products (active and archived), by name. Live, not cached. */
export async function listAdminProducts(
  params: ProductListParams,
): Promise<{ rows: AdminProductRow[]; total: number }> {
  await requireAdmin("catalog");
  let query = createSupabaseAdminClient()
    .from("products")
    .select(
      `id, slug, name, is_active, is_featured, product_type,
       product_variants (price_lkr, stock, is_active),
       product_images (path, sort_order)`,
      { count: "exact" },
    );
  if (params.status) query = query.eq("is_active", params.status === "active");
  if (params.q) query = query.ilike("name", likePattern(params.q));

  const from = (params.page - 1) * PRODUCTS_PER_PAGE;
  const { data, count, error } = await query
    .order("name")
    .range(from, from + PRODUCTS_PER_PAGE - 1);
  // PostgREST answers a page past the end with 416; show it as empty.
  if (error && error.code !== "PGRST103") {
    throw new Error(`Product list failed: ${error.code}`);
  }

  return {
    total: count ?? 0,
    rows: (data ?? []).map((p) => {
      const active = p.product_variants.filter((v) => v.is_active);
      const prices = active.map((v) => v.price_lkr);
      const first = [...p.product_images].sort(
        (a, b) => a.sort_order - b.sort_order,
      )[0];
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        image: resolveImagePath(first?.path),
        isActive: p.is_active,
        isFeatured: p.is_featured,
        productType: p.product_type,
        variantCount: p.product_variants.length,
        minPrice: prices.length ? Math.min(...prices) : null,
        maxPrice: prices.length ? Math.max(...prices) : null,
        stock: active.reduce((sum, v) => sum + v.stock, 0),
        soldOut: active.filter((v) => v.stock <= 0).length,
        lowStock: active.filter(
          (v) => v.stock > 0 && v.stock < commerceConfig.lowStockThreshold,
        ).length,
      };
    }),
  };
}

export type AdminProductImage = {
  id: string;
  path: string;
  url: string;
  alt: string;
};

/** The product as form values, plus its images. Null when it doesn't exist. */
export async function getAdminProduct(id: string): Promise<{
  id: string;
  /** Changes on every save; remounts the form with fresh values. */
  version: string;
  values: ProductFormValues;
  images: AdminProductImage[];
} | null> {
  await requireAdmin("catalog");
  const { data, error } = await createSupabaseAdminClient()
    .from("products")
    .select(
      `id, slug, name, short_description, description, product_type, gender, occasions,
       concentration, longevity, projection, sweetness, freshness, seasons,
       scent_story, is_active, is_featured, updated_at,
       product_variants (id, label, sku, price_lkr, compare_at_lkr, stock, sort_order, is_active),
       product_images (id, path, alt, sort_order),
       product_collections (collection_id),
       product_notes (note_id, tier, sort_order)`,
    )
    .eq("id", id)
    .order("sort_order", { referencedTable: "product_variants" })
    .order("sort_order", { referencedTable: "product_images" })
    .order("sort_order", { referencedTable: "product_notes" })
    .maybeSingle();
  if (error) throw new Error(`Product lookup failed: ${error.code}`);
  if (!data) return null;

  return {
    id: data.id,
    version: data.updated_at,
    values: {
      name: data.name,
      slug: data.slug,
      shortDescription: data.short_description ?? "",
      description: data.description ?? "",
      productType: data.product_type,
      gender: (data.gender as ProductFormValues["gender"]) ?? "",
      occasions: data.occasions as ProductFormValues["occasions"],
      concentration: data.concentration ?? "",
      longevity: data.longevity ?? "",
      projection: data.projection,
      sweetness: data.sweetness,
      freshness: data.freshness,
      seasons: data.seasons as ProductFormValues["seasons"],
      scentStory: data.scent_story ?? "",
      isActive: data.is_active,
      isFeatured: data.is_featured,
      variants: data.product_variants.map((v) => ({
        id: v.id,
        label: v.label,
        sku: v.sku ?? "",
        price: v.price_lkr,
        compareAt: v.compare_at_lkr,
        stock: v.stock,
        stockSeen: v.stock,
        isActive: v.is_active,
      })),
      collectionIds: data.product_collections.map((c) => c.collection_id),
      notes: data.product_notes.map((n) => ({
        noteId: n.note_id,
        tier: (n.tier as ProductFormValues["notes"][number]["tier"]) ?? "",
      })),
    },
    images: data.product_images.map((i) => ({
      id: i.id,
      path: i.path,
      url: resolveImagePath(i.path),
      alt: i.alt,
    })),
  };
}

export type ProductFormOptions = {
  collections: { id: string; name: string; isActive: boolean }[];
  notes: { id: string; name: string }[];
};

/** Every collection and note, for the form's pickers. */
export async function getProductFormOptions(): Promise<ProductFormOptions> {
  await requireAdmin("catalog");
  const db = createSupabaseAdminClient();
  const [collections, notes] = await Promise.all([
    db.from("collections").select("id, name, is_active").order("sort_order"),
    db.from("notes").select("id, name").order("name"),
  ]);
  if (collections.error || notes.error) {
    throw new Error(
      `Form options failed: ${(collections.error ?? notes.error)?.code}`,
    );
  }
  return {
    collections: collections.data.map((c) => ({
      id: c.id,
      name: c.name,
      isActive: c.is_active,
    })),
    notes: notes.data,
  };
}
