import { JsonLd } from "@/components/common/json-ld";
import { productHref } from "@/components/product/product-card";
import { siteConfig } from "@/config";
import type {
  CatalogCollection,
  ProductCardData,
} from "@/features/catalog/types";

import { collectionHref } from "./collection-href";

/** schema.org CollectionPage listing the collection's products. */
export function CollectionJsonLd({
  collection,
  products,
  description,
}: {
  collection: CatalogCollection;
  products: ProductCardData[];
  description: string;
}) {
  const url = `${siteConfig.url}${collectionHref(collection.slug)}`;
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: collection.name,
        description,
        url,
        isPartOf: {
          "@type": "WebSite",
          name: siteConfig.name,
          url: siteConfig.url,
        },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: products.length,
          itemListElement: products.map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: `${siteConfig.url}${productHref(p.slug)}`,
            name: p.name,
            image: new URL(p.image.src, siteConfig.url).href,
          })),
        },
      }}
    />
  );
}
