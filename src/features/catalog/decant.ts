import { productConfig } from "@/config";

import type { ProductCardData } from "./types";

export type DecantBadge = { size: string; detail: string };

/** The decant badge (8ml, 100+ sprays) when the product is a decant. */
export function decantBadge(
  product: Pick<ProductCardData, "productType">,
): DecantBadge | null {
  const { size, detail } = productConfig.decantBadge;
  return product.productType === "decant" ? { size, detail } : null;
}

/** One-line badge text: "8ml · 100+ sprays". */
export function decantText(badge: DecantBadge): string;
export function decantText(badge: DecantBadge | null): string | undefined;
export function decantText(badge: DecantBadge | null) {
  return badge ? `${badge.size} · ${badge.detail}` : undefined;
}
