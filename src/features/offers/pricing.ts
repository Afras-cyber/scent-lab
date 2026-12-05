import type { AppliedOffer, LiveOffer } from "./types";

// Mirrors offer_apply / offer_covers / offer_prices in
// supabase/migrations/20261210100000_offers.sql, which decide what an order
// costs. This copy only prices the cached catalog for display; keep the two
// in step (tests/unit/offers.test.ts and 10_offers.test.sql share cases).

type PricedOffer = Pick<LiveOffer, "discountType" | "discountValue">;

/** The offer's price for `price`, or null when it doesn't lower it. */
export function offerApply(offer: PricedOffer, price: number): number | null {
  if (offer.discountType === "percent") {
    // round(price × (100 − pct) / 100), half up, in whole numbers.
    const next = Math.floor((price * (100 - offer.discountValue) + 50) / 100);
    return next < price ? next : null;
  }
  // A fixed amount never makes an item free.
  return price > offer.discountValue ? price - offer.discountValue : null;
}

export function offerCovers(
  offer: Pick<LiveOffer, "scope" | "productIds">,
  productId: string,
): boolean {
  return offer.scope === "all" || (offer.productIds ?? []).includes(productId);
}

/**
 * The best price for one variant among the live offers (in priority order):
 * the lowest wins, ties go to the earlier offer, offers never stack.
 */
export function bestOfferPrice(
  price: number,
  productId: string,
  offers: readonly LiveOffer[],
): { price: number; offer: LiveOffer | null } {
  let best: { price: number; offer: LiveOffer | null } = { price, offer: null };
  for (const offer of offers) {
    if (!offerCovers(offer, productId)) continue;
    const next = offerApply(offer, price);
    if (next !== null && next < best.price) best = { price: next, offer };
  }
  return best;
}

/**
 * The struck-through "was" price next to an offer price: the higher of the
 * list price and the variant's own compare-at price.
 */
export function wasPrice(
  listPrice: number,
  compareAt: number | null,
  price: number,
): number | null {
  const was = Math.max(listPrice, compareAt ?? 0);
  return was > price ? was : null;
}

export function toAppliedOffer(offer: LiveOffer): AppliedOffer {
  return {
    id: offer.id,
    slug: offer.slug,
    title: offer.title,
    endsAt: offer.endsAt,
  };
}
