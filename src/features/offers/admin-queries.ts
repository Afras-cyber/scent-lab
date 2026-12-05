import "server-only";

import { requireAdmin } from "@/lib/auth/guards";
import { isoToColomboInput } from "@/lib/colombo-time";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  offerStatus,
  type OfferFormValues,
  type OfferProductOption,
  type OfferStatus,
} from "./schemas";
import type { DiscountType, OfferScope } from "./types";

export type AdminOfferRow = {
  id: string;
  title: string;
  discountType: DiscountType;
  discountValue: number;
  scope: OfferScope;
  /** Collections or products picked, for "3 collections". */
  picked: number;
  status: OfferStatus;
  /** The offer the storefront bar shows right now. */
  inBar: boolean;
  startsAt: string | null;
  endsAt: string;
};

/** Every offer in priority order, with its status now. Live, not cached. */
export async function listAdminOffers(): Promise<AdminOfferRow[]> {
  await requireAdmin("catalog");
  const { data, error } = await createSupabaseAdminClient()
    .from("offers")
    .select(
      "id, title, discount_type, discount_value, scope, starts_at, ends_at, is_active, show_in_bar, offer_collections(count), offer_products(count)",
    )
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`Offer list failed: ${error.code}`);

  const now = new Date();
  let barTaken = false;
  return data.map((o) => {
    const status = offerStatus(
      { isActive: o.is_active, startsAt: o.starts_at, endsAt: o.ends_at },
      now,
    );
    // Same pick as getBarOffer: the first live offer marked for the bar.
    const inBar = status === "live" && o.show_in_bar && !barTaken;
    if (inBar) barTaken = true;
    return {
      id: o.id,
      title: o.title,
      discountType: o.discount_type as DiscountType,
      discountValue: o.discount_value,
      scope: o.scope as OfferScope,
      picked:
        o.scope === "collections"
          ? (o.offer_collections[0]?.count ?? 0)
          : o.scope === "products"
            ? (o.offer_products[0]?.count ?? 0)
            : 0,
      status,
      inBar,
      startsAt: o.starts_at,
      endsAt: o.ends_at,
    };
  });
}

export type AdminOffer = { id: string; values: OfferFormValues };

/** The offer as form values. */
export async function getAdminOffer(id: string): Promise<AdminOffer | null> {
  await requireAdmin("catalog");
  const { data, error } = await createSupabaseAdminClient()
    .from("offers")
    .select(
      "id, slug, title, discount_type, discount_value, scope, starts_at, ends_at, is_active, show_in_bar, offer_collections(collection_id), offer_products(product_id)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Offer lookup failed: ${error.code}`);
  if (!data) return null;

  return {
    id: data.id,
    values: {
      title: data.title,
      slug: data.slug,
      discountType: data.discount_type as DiscountType,
      discountValue: data.discount_value,
      scope: data.scope as OfferScope,
      collectionIds: data.offer_collections.map((c) => c.collection_id),
      productIds: data.offer_products.map((p) => p.product_id),
      isActive: data.is_active,
      showInBar: data.show_in_bar,
      startsAt: data.starts_at ? isoToColomboInput(data.starts_at) : "",
      endsAt: isoToColomboInput(data.ends_at),
    },
  };
}

export type OfferFormOptions = {
  collections: { id: string; name: string; isActive: boolean }[];
  products: OfferProductOption[];
};

/** Collections and products for the form's pickers and coverage count. */
export async function getOfferFormOptions(): Promise<OfferFormOptions> {
  await requireAdmin("catalog");
  const db = createSupabaseAdminClient();
  const [collections, products] = await Promise.all([
    db.from("collections").select("id, name, is_active").order("sort_order"),
    db
      .from("products")
      .select(
        "id, name, is_active, product_collections(collection_id), product_variants(price_lkr, is_active)",
      )
      .order("name"),
  ]);
  if (collections.error || products.error) {
    throw new Error(
      `Offer form options failed: ${(collections.error ?? products.error)?.code}`,
    );
  }

  return {
    collections: collections.data.map((c) => ({
      id: c.id,
      name: c.name,
      isActive: c.is_active,
    })),
    products: products.data.map((p) => {
      const prices = p.product_variants
        .filter((v) => v.is_active)
        .map((v) => v.price_lkr);
      return {
        id: p.id,
        name: p.name,
        isActive: p.is_active,
        collectionIds: p.product_collections.map((c) => c.collection_id),
        minPrice: prices.length ? Math.min(...prices) : null,
      };
    }),
  };
}
