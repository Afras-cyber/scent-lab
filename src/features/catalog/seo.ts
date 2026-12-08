import { seoConfig } from "@/config";
import { formatLKR } from "@/lib/format";
import { metaDescription } from "@/lib/seo";
import { fillMessage } from "@/lib/whatsapp/link";

import type { CollectionStats } from "./filter";
import type { ProductDetail } from "./types";

const copy = seoConfig.descriptions;

/** "a, b and c" */
function listOf(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${copy.and} ${items.at(-1)}`;
}

/**
 * Search description for a product: its short description (or a sentence
 * built from gender and notes) plus the price and delivery line.
 */
export function productDescription(
  product: Pick<
    ProductDetail,
    "name" | "shortDescription" | "gender" | "notes" | "price" | "variantCount"
  > & { profile: Pick<ProductDetail["profile"], "pyramid"> },
): string {
  const top = product.profile.pyramid.top.length
    ? product.profile.pyramid.top
    : product.notes;
  const notes = top.slice(0, 3).map((n) => n.name.toLowerCase());
  const intro =
    product.shortDescription?.trim() ||
    fillMessage(copy.product, {
      name: product.name,
      gender: product.gender ? copy.gender[product.gender] : "",
      notes: notes.length
        ? fillMessage(copy.notes, { list: listOf(notes) })
        : "",
    });
  const price = fillMessage(copy.productPrice, {
    from: product.variantCount > 1 ? copy.from : "",
    price: formatLKR(product.price),
  });
  return metaDescription(`${intro.replace(/[.!]?$/, ".")} ${price}`);
}

/**
 * Search description for a collection: its own description followed by the
 * count and starting price, or a built sentence when it has none.
 */
export function collectionDescription(
  name: string,
  own: string | null,
  stats: CollectionStats | undefined,
): string {
  if (own?.trim()) {
    const suffix = stats
      ? fillMessage(copy.collectionSuffix, {
          count: stats.count,
          price: formatLKR(stats.minPrice),
        })
      : "";
    return metaDescription(`${own.trim().replace(/[.!]?$/, ".")} ${suffix}`);
  }
  return metaDescription(
    stats
      ? fillMessage(copy.collection, {
          name,
          count: stats.count,
          price: formatLKR(stats.minPrice),
        })
      : fillMessage(copy.collectionEmpty, { name }),
  );
}
