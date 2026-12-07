import { productConfig } from "@/config";

import type { ProductCardData } from "./types";

export type DecantBadge = { size: string; detail: string };

/** The decant badge (8ml, 100+ sprays) when the product is in the decant collection. */
export function decantBadge(
  product: Pick<ProductCardData, "collectionSlugs">,
): DecantBadge | null {
  const { collectionSlug, size, detail } = productConfig.decantBadge;
  return product.collectionSlugs.includes(collectionSlug)
    ? { size, detail }
    : null;
}

/** One-line badge text: "8ml · 100+ sprays". */
export function decantText(badge: DecantBadge): string;
export function decantText(badge: DecantBadge | null): string | undefined;
export function decantText(badge: DecantBadge | null) {
  return badge ? `${badge.size} · ${badge.detail}` : undefined;
}
