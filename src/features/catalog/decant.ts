import { productConfig } from "@/config";

import type { ProductCardData } from "./types";

/** The decant badge ("8ml · 100+ sprays") when the product is in the decant collection. */
export function decantBadge(
  product: Pick<ProductCardData, "collectionSlugs">,
): string | null {
  const { collectionSlug, label } = productConfig.decantBadge;
  return product.collectionSlugs.includes(collectionSlug) ? label : null;
}
