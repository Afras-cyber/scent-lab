import { offersConfig } from "@/config";
import { formatLKR } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

import type { LiveOffer } from "./types";

type BarOffer = Pick<
  LiveOffer,
  "slug" | "discountType" | "discountValue" | "scope" | "collectionSlugs"
>;

/** The bar's pill: "20% OFF" or "Rs 500 OFF". */
export function offerBadge(
  offer: Pick<LiveOffer, "discountType" | "discountValue">,
): string {
  return offer.discountType === "percent"
    ? fillMessage(offersConfig.badge.percent, { value: offer.discountValue })
    : fillMessage(offersConfig.badge.fixed, {
        value: formatLKR(offer.discountValue),
      });
}

/**
 * Where the bar leads: the collection page when the offer names exactly one
 * collection, else the shop filtered to the offer's products.
 */
export function offerHref(offer: BarOffer): string {
  const [only, ...rest] = offer.collectionSlugs;
  return offer.scope === "collections" && only && rest.length === 0
    ? `/collections/${only}`
    : `/shop?offer=${offer.slug}`;
}
