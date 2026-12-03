import "server-only";

import { requireAdmin } from "@/lib/auth/guards";
import { resolveImagePath } from "@/lib/images";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import type { CollectionFormValues } from "./schemas";

export type AdminCollectionRow = {
  id: string;
  slug: string;
  name: string;
  /** Null when no image is set. */
  image: string | null;
  isActive: boolean;
  productCount: number;
};

/** Every collection (active and hidden) in shop order. Live, not cached. */
export async function listAdminCollections(): Promise<AdminCollectionRow[]> {
  await requireAdmin("catalog");
  const { data, error } = await createSupabaseAdminClient()
    .from("collections")
    .select(
      "id, slug, name, image_path, is_active, product_collections (count)",
    )
    .order("sort_order")
    .order("name");
  if (error) throw new Error(`Collection list failed: ${error.code}`);

  return data.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    image: c.image_path ? resolveImagePath(c.image_path) : null,
    isActive: c.is_active,
    productCount: c.product_collections[0]?.count ?? 0,
  }));
}

export type AdminCollection = {
  id: string;
  values: CollectionFormValues;
  image: string | null;
  products: { id: string; name: string; isActive: boolean }[];
};

/** The collection as form values, with its image and products. */
export async function getAdminCollection(
  id: string,
): Promise<AdminCollection | null> {
  await requireAdmin("catalog");
  const { data, error } = await createSupabaseAdminClient()
    .from("collections")
    .select(
      `id, slug, name, description, image_path, is_active,
       product_collections (products (id, name, is_active))`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Collection lookup failed: ${error.code}`);
  if (!data) return null;

  return {
    id: data.id,
    values: {
      name: data.name,
      slug: data.slug,
      description: data.description ?? "",
      isActive: data.is_active,
    },
    image: data.image_path ? resolveImagePath(data.image_path) : null,
    products: data.product_collections
      .flatMap((pc) => (pc.products ? [pc.products] : []))
      .map((p) => ({ id: p.id, name: p.name, isActive: p.is_active }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}
