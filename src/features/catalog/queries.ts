import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import { commerceConfig } from "@/config";
import { productTypeSchema } from "@/config/schema";
import { getLiveOffers, OFFERS_TAG } from "@/features/offers/queries";
import { resolveImagePath } from "@/lib/images";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { filterProducts } from "./filter";
import { toProductCard, toProductDetail } from "./mappers";
import type { ShopFilters } from "./schemas";
import type {
  Banner,
  CatalogCollection,
  CatalogNote,
  DeliverySettings,
  DeliveryZone,
  ProductCardData,
  ProductDetail,
  ProductRow,
  Review,
  ReviewSummary,
} from "./types";

// Public catalog reads. RLS already hides inactive products, variants and
// collections. Cache tags let admin changes call revalidateTag (Phase 4).
export const CATALOG_TAGS = {
  products: "products",
  collections: "collections",
  banners: "banners",
  reviews: "reviews",
  deliveryZones: "delivery-zones",
  settings: "settings",
  offers: OFFERS_TAG,
} as const;

const PRODUCT_COLUMNS = `
  id, slug, name, short_description, gender, occasions, is_featured,
  product_type, rating_avg, rating_count, created_at,
  product_variants (id, label, price_lkr, compare_at_lkr, stock, sort_order),
  product_images (path, alt, width, height, sort_order),
  product_notes (sort_order, notes (slug, name)),
  product_collections (collections (slug, name))
`;

// The product page adds the long text, the scent profile and note tiers.
const DETAIL_COLUMNS = `
  id, slug, name, short_description, description, gender, occasions, is_featured,
  product_type, rating_avg, rating_count, created_at,
  concentration, longevity, projection, sweetness, freshness, seasons, scent_story,
  product_variants (id, label, price_lkr, compare_at_lkr, stock, sort_order),
  product_images (path, alt, width, height, sort_order),
  product_notes (sort_order, tier, notes (slug, name)),
  product_collections (collections (slug, name))
`;

// Column grants on `reviews`: list columns explicitly, never "*".
const REVIEW_COLUMNS =
  "id, product_id, customer_name, location, rating, title, body, is_verified, created_at, source, audio_path, audio_seconds, image_path";

// Products are cached for hours, offers only until the next start or end.
// Offers are applied here, outside the products cache: an outer "use cache"
// keeps its own lifetime, so applying them inside would keep ended offers
// for hours.

async function getProductRows(): Promise<ProductRow[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAGS.products);

  const { data, error } = await createSupabaseServerClient()
    .from("products")
    .select(PRODUCT_COLUMNS)
    .order("created_at", { ascending: false })
    .overrideTypes<ProductRow[], { merge: false }>();
  if (error) throw new Error(`getCatalog: ${error.message}`);
  return data;
}

/** Every active, buyable product as card data, priced with live offers. */
export async function getCatalog(): Promise<ProductCardData[]> {
  const [rows, { offers }] = await Promise.all([
    getProductRows(),
    getLiveOffers(),
  ]);
  return rows.flatMap((row) => toProductCard(row, offers) ?? []);
}

export async function listProducts(filters: ShopFilters) {
  return filterProducts(await getCatalog(), filters);
}

export async function getFeaturedProducts(limit = 8) {
  const products = await listProducts({ sort: "trending" });
  return products.slice(0, limit);
}

async function getProductRow(slug: string): Promise<ProductRow | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAGS.products, `product:${slug}`);

  const { data, error } = await createSupabaseServerClient()
    .from("products")
    .select(DETAIL_COLUMNS)
    .eq("slug", slug)
    .maybeSingle()
    .overrideTypes<ProductRow | null, { merge: false }>();
  if (error) throw new Error(`getProductBySlug: ${error.message}`);
  return data;
}

export async function getProductBySlug(
  slug: string,
): Promise<ProductDetail | null> {
  const [row, { offers }] = await Promise.all([
    getProductRow(slug),
    getLiveOffers(),
  ]);
  return row ? toProductDetail(row, offers) : null;
}

/** Products sharing a collection or note with `product`, best matches first. */
export async function getRelatedProducts(product: ProductCardData, limit = 4) {
  const notes = new Set(product.notes.map((n) => n.slug));
  const collections = new Set(product.collectionSlugs);
  const score = (p: ProductCardData) =>
    p.collectionSlugs.filter((c) => collections.has(c)).length * 2 +
    p.notes.filter((n) => notes.has(n.slug)).length;

  return (await listProducts({ sort: "trending" }))
    .filter((p) => p.id !== product.id && score(p) > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit);
}

export async function listCollections(): Promise<CatalogCollection[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAGS.collections);

  const { data, error } = await createSupabaseServerClient()
    .from("collections")
    .select("id, slug, name, description, image_path")
    .order("sort_order");
  if (error) throw new Error(`listCollections: ${error.message}`);
  return data.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    image: c.image_path ? resolveImagePath(c.image_path) : null,
  }));
}

export async function getCollectionBySlug(slug: string) {
  return (await listCollections()).find((c) => c.slug === slug) ?? null;
}

export async function listNotes(): Promise<CatalogNote[]> {
  "use cache";
  cacheLife("days");
  cacheTag(CATALOG_TAGS.products);

  const { data, error } = await createSupabaseServerClient()
    .from("notes")
    .select("slug, name")
    .order("name");
  if (error) throw new Error(`listNotes: ${error.message}`);
  return data;
}

export async function getBanners(
  placement: "hero" | "promo",
): Promise<Banner[]> {
  "use cache";
  // Short lifetime: the RLS policy hides banners outside starts_at..ends_at.
  cacheLife("minutes");
  cacheTag(CATALOG_TAGS.banners);

  const { data, error } = await createSupabaseServerClient()
    .from("banners")
    .select(
      "id, title, subtitle, cta_label, cta_href, image_desktop_path, image_mobile_path, alt",
    )
    .eq("placement", placement)
    .order("sort_order");
  if (error) throw new Error(`getBanners: ${error.message}`);
  return data.map((b) => ({
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    ctaLabel: b.cta_label,
    ctaHref: b.cta_href,
    imageDesktop: resolveImagePath(b.image_desktop_path, "banners"),
    imageMobile: b.image_mobile_path
      ? resolveImagePath(b.image_mobile_path, "banners")
      : null,
    alt: b.alt,
  }));
}

type ReviewRow = {
  id: string;
  product_id: string | null;
  customer_name: string;
  location: string | null;
  rating: number;
  title: string | null;
  body: string;
  is_verified: boolean;
  created_at: string;
  source: string;
  audio_path: string | null;
  audio_seconds: number | null;
  image_path: string | null;
  products?: { slug: string; name: string } | null;
};

function toReview(r: ReviewRow): Review {
  return {
    id: r.id,
    customerName: r.customer_name,
    location: r.location,
    rating: r.rating,
    title: r.title,
    body: r.body,
    isVerified: r.is_verified,
    createdAt: r.created_at,
    product: r.products ?? undefined,
    fromWhatsapp: r.source === "whatsapp",
    isShopReview: r.product_id === null,
    voiceNote:
      r.audio_path && r.audio_seconds
        ? {
            src: resolveImagePath(r.audio_path, "reviews"),
            seconds: r.audio_seconds,
          }
        : null,
    screenshot: r.image_path ? resolveImagePath(r.image_path, "reviews") : null,
  };
}

export async function getProductReviews(
  productId: string,
  limit = 20,
): Promise<Review[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAGS.reviews);

  const { data, error } = await createSupabaseServerClient()
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .eq("product_id", productId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`getProductReviews: ${error.message}`);
  return data.map(toReview);
}

/** Latest approved reviews with their product, for the home page. */
export async function getLatestReviews(limit = 6): Promise<Review[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAGS.reviews);

  const { data, error } = await createSupabaseServerClient()
    .from("reviews")
    .select(`${REVIEW_COLUMNS}, products (slug, name)`)
    .order("rating", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit)
    .overrideTypes<ReviewRow[], { merge: false }>();
  if (error) throw new Error(`getLatestReviews: ${error.message}`);
  return data.map(toReview);
}

/**
 * Average, count and 1–5 star breakdown of approved reviews: all of them, or
 * one product's when `productId` is given.
 */
export async function getReviewSummary(
  productId?: string,
): Promise<ReviewSummary> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAGS.reviews);

  // RLS returns approved reviews only. Fine for the expected volume; switch
  // to an aggregate view if it grows to many thousands.
  let query = createSupabaseServerClient().from("reviews").select("rating");
  if (productId) query = query.eq("product_id", productId);
  const { data, error } = await query;
  if (error) throw new Error(`getReviewSummary: ${error.message}`);

  const counts: ReviewSummary["counts"] = [0, 0, 0, 0, 0];
  for (const { rating } of data) {
    if (rating >= 1 && rating <= 5) counts[rating - 1]! += 1;
  }
  const total = counts.reduce((sum, n) => sum + n, 0);
  const average =
    total === 0
      ? 0
      : counts.reduce((sum, n, i) => sum + n * (i + 1), 0) / total;
  return { average, total, counts };
}

/** Active delivery districts with their fee, for the product page checker. */
export async function getDeliveryZones(): Promise<DeliveryZone[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAGS.deliveryZones);

  const { data, error } = await createSupabaseServerClient()
    .from("delivery_zones")
    .select("district, fee_lkr, estimated_days, flash_available")
    .order("sort_order");
  if (error) throw new Error(`getDeliveryZones: ${error.message}`);
  return data.map((z) => ({
    district: z.district,
    fee: z.fee_lkr,
    estimatedDays: z.estimated_days,
    flashAvailable: z.flash_available,
  }));
}

const DELIVERY_SETTING_KEYS = [
  "free_delivery_threshold_lkr",
  "free_delivery_enabled",
  "free_delivery_types",
  "flash_delivery",
  "cod_handling",
] as const;

const flashSettingSchema = z.object({
  enabled: z.boolean(),
  hours: z.string(),
  pickupArea: z.string(),
});

const freeTypesSchema = z.array(productTypeSchema);

const codHandlingSchema = z.object({
  enabled: z.boolean(),
  fee: z.number().int().min(0),
});

/**
 * Free-delivery threshold (`null` when staff switch free delivery off) and
 * the product types that count towards it, the Flash delivery settings and
 * COD handling charges. Missing rows fall back to the config threshold and
 * types, free delivery on, Flash and handling off. No type ticked means no
 * free delivery.
 */
export async function getDeliverySettings(): Promise<DeliverySettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAGS.settings);

  const { data, error } = await createSupabaseServerClient()
    .from("site_settings")
    .select("key, value")
    .in("key", DELIVERY_SETTING_KEYS);
  if (error) throw new Error(`getDeliverySettings: ${error.message}`);
  const value = (key: (typeof DELIVERY_SETTING_KEYS)[number]) =>
    data.find((row) => row.key === key)?.value;

  const threshold = Number(value("free_delivery_threshold_lkr"));
  const types = freeTypesSchema.safeParse(value("free_delivery_types"));
  const freeDeliveryTypes = types.success
    ? [...new Set(types.data)]
    : [...commerceConfig.freeDeliveryTypes];
  const flash = flashSettingSchema.safeParse(value("flash_delivery"));
  const handling = codHandlingSchema.safeParse(value("cod_handling"));
  return {
    freeDeliveryThreshold:
      value("free_delivery_enabled") === false || freeDeliveryTypes.length === 0
        ? null
        : Number.isInteger(threshold) && threshold >= 0
          ? threshold
          : commerceConfig.freeDeliveryThresholdLkr,
    freeDeliveryTypes,
    flash:
      flash.success && flash.data.enabled
        ? flash.data
        : { enabled: false, hours: "", pickupArea: "" },
    codHandlingFee:
      handling.success && handling.data.enabled && handling.data.fee > 0
        ? handling.data.fee
        : null,
  };
}
