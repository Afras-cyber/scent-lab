import type { ProductType } from "@/config/schema";
import type { AppliedOffer } from "@/features/offers/types";

export type Gender = "men" | "women" | "unisex";

export type CatalogImage = {
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
};

export type CatalogNote = { slug: string; name: string };

export type CatalogCollection = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  image: string | null;
};

export type ProductVariant = {
  id: string;
  label: string;
  /** What it costs now: the best live offer applied. */
  price: number;
  /** Struck-through "was" price: the list price under an offer, else compare-at. */
  compareAt: number | null;
  stock: number;
  offer: AppliedOffer | null;
};

/** Everything a product card, filter or search needs. Prices in whole rupees. */
export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  gender: Gender | null;
  occasions: string[];
  productType: ProductType;
  isFeatured: boolean;
  ratingAvg: number;
  ratingCount: number;
  createdAt: string;
  image: CatalogImage;
  /** Cheapest active variant; the card shows "From" when there are several. */
  defaultVariantId: string;
  price: number;
  compareAt: number | null;
  variantCount: number;
  /** Every active variant, so a card can tell when any size is in the cart. */
  variantIds: string[];
  onSale: boolean;
  /** The offer behind the card's price, else any offer on another size. */
  offer: AppliedOffer | null;
  /** Every live offer that lowers a price of this product (`?offer=`). */
  offerSlugs: string[];
  inStock: boolean;
  /** In stock, but every variant is under `commerceConfig.lowStockThreshold`. */
  lowStock: boolean;
  notes: CatalogNote[];
  collectionSlugs: string[];
  /** Normalized bottle sizes from the variant labels, e.g. ["6ml", "12ml"]. */
  sizes: string[];
};

export type NoteTier = "top" | "heart" | "base";
export type Season = "spring" | "summer" | "autumn" | "winter";

/** Product page "Scent profile". Levels run 1–5; null hides that bar. */
export type ScentProfile = {
  concentration: string | null;
  longevity: string | null;
  projection: number | null;
  sweetness: number | null;
  freshness: number | null;
  seasons: Season[];
  story: string | null;
  /** Notes grouped for the pyramid; untiered notes are left out. */
  pyramid: Record<NoteTier, CatalogNote[]>;
};

export type ProductDetail = ProductCardData & {
  description: string | null;
  variants: ProductVariant[];
  images: CatalogImage[];
  collections: { slug: string; name: string }[];
  profile: ScentProfile;
};

export type DeliveryZone = {
  district: string;
  fee: number;
  estimatedDays: string;
  /** Flash delivery (customer-booked pickup) is offered in this district. */
  flashAvailable: boolean;
};

/** Delivery rules staff edit at /admin/delivery. */
export type DeliverySettings = {
  /**
   * Free courier delivery once the lines of `freeDeliveryTypes` reach it;
   * `null` when switched off or no type counts.
   */
  freeDeliveryThreshold: number | null;
  /** Product types whose lines count towards the threshold (never empty). */
  freeDeliveryTypes: ProductType[];
  flash: FlashSettings;
  /** Handling charges added to Cash on Delivery orders; `null` when off. */
  codHandlingFee: number | null;
};

export type FlashSettings = {
  enabled: boolean;
  /** e.g. "11 AM – 6:30 PM". */
  hours: string;
  /** Where the customer's Uber/PickMe collects the order. */
  pickupArea: string;
};

export type Review = {
  id: string;
  customerName: string;
  location: string | null;
  rating: number;
  title: string | null;
  body: string;
  isVerified: boolean;
  createdAt: string;
  product?: { slug: string; name: string };
  /** Added by staff from a WhatsApp message. */
  fromWhatsapp: boolean;
  /** About the shop (service, delivery), not one perfume. */
  isShopReview: boolean;
  voiceNote: { src: string; seconds: number } | null;
  screenshot: string | null;
};

export type ReviewSummary = {
  average: number;
  total: number;
  /** Review counts for 1, 2, 3, 4 and 5 stars. */
  counts: [number, number, number, number, number];
};

export type Banner = {
  id: string;
  title: string;
  subtitle: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  imageDesktop: string;
  imageMobile: string | null;
  alt: string;
};

/** Shape of a `products` row with the embeds selected in `queries.ts`. */
export type ProductRow = {
  id: string;
  slug: string;
  name: string;
  short_description: string | null;
  description?: string | null;
  gender: string | null;
  occasions: string[];
  is_featured: boolean;
  product_type: ProductType;
  rating_avg: number;
  rating_count: number;
  created_at: string;
  // Scent profile: only the product page query selects these.
  concentration?: string | null;
  longevity?: string | null;
  projection?: number | null;
  sweetness?: number | null;
  freshness?: number | null;
  seasons?: string[];
  scent_story?: string | null;
  product_variants: {
    id: string;
    label: string;
    price_lkr: number;
    compare_at_lkr: number | null;
    stock: number;
    sort_order: number;
  }[];
  product_images: {
    path: string;
    alt: string;
    width: number | null;
    height: number | null;
    sort_order: number;
  }[];
  product_notes: {
    sort_order: number;
    tier?: string | null;
    notes: { slug: string; name: string } | null;
  }[];
  product_collections: {
    collections: { slug: string; name: string } | null;
  }[];
};
