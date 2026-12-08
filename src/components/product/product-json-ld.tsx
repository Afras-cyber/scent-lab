import { JsonLd } from "@/components/common/json-ld";
import { siteConfig } from "@/config";
import { sizeParam } from "@/features/catalog/size-param";
import type { ProductDetail } from "@/features/catalog/types";

import { productHref } from "./product-card";

const audience = {
  men: "male",
  women: "female",
  unisex: "unisex",
} as const;

/**
 * schema.org Product with one Offer per size, for rich results. Shipping and
 * return policy markup are left out on purpose: fees vary by district and
 * only damaged or wrong items are replaced, which the markup can't express.
 */
export function ProductJsonLd({
  product,
  description,
}: {
  product: ProductDetail;
  description: string;
}) {
  const url = `${siteConfig.url}${productHref(product.slug)}`;
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description,
    image: product.images.map((img) => new URL(img.src, siteConfig.url).href),
    url,
    sku: product.slug,
    category: "Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne",
    brand: { "@type": "Brand", name: siteConfig.name },
    audience: product.gender
      ? {
          "@type": "PeopleAudience",
          suggestedGender: audience[product.gender],
        }
      : undefined,
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      name: v.label,
      sku: `${product.slug}-${sizeParam(v.label)}`,
      url: `${url}?size=${sizeParam(v.label)}`,
      price: v.price,
      priceCurrency: siteConfig.currency.code,
      // A sale price is valid until its offer ends.
      priceValidUntil: v.offer ? v.offer.endsAt.slice(0, 10) : undefined,
      availability:
        v.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: siteConfig.legalName,
        url: siteConfig.url,
      },
    })),
    aggregateRating:
      product.ratingCount > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: product.ratingAvg,
            reviewCount: product.ratingCount,
          }
        : undefined,
  };

  return <JsonLd data={data} />;
}
