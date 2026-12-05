export type DiscountType = "percent" | "fixed";
export type OfferScope = "all" | "collections" | "products";

/** A live offer, as `live_offers()` returns it. Money in whole rupees. */
export type LiveOffer = {
  id: string;
  slug: string;
  title: string;
  discountType: DiscountType;
  /** Percent (1–90) or rupees off each item. */
  discountValue: number;
  scope: OfferScope;
  startsAt: string | null;
  endsAt: string;
  showInBar: boolean;
  updatedAt: string;
  /** Active products a collections/products offer covers; null for "all". */
  productIds: string[] | null;
  /** Active collections the offer names (the bar links to a single one). */
  collectionSlugs: string[];
};

export type LiveOffers = {
  /** In priority order. */
  offers: LiveOffer[];
  /** When the set of live offers next changes (a start or an end). */
  nextChangeAt: string | null;
};

/** The offer behind a price, as cards, variants and the countdown need it. */
export type AppliedOffer = {
  id: string;
  slug: string;
  title: string;
  endsAt: string;
};
