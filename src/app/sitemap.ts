import type { MetadataRoute } from "next";

import { collectionHref } from "@/components/collections/collection-href";
import { productHref } from "@/components/product/product-card";
import { siteConfig } from "@/config";
import { getCatalog, listCollections } from "@/features/catalog/queries";

// Pages worth indexing. Search, checkout, order pages and the admin are kept
// out (robots.ts and their own noindex).
const STATIC_PATHS = [
  "/",
  "/shop",
  "/collections",
  "/track-order",
  "/terms",
  "/privacy",
  "/about",
  "/faq",
  "/delivery-returns",
];

/** Every public page: static pages, active collections and products. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, collections] = await Promise.all([
    getCatalog(),
    listCollections(),
  ]);
  const url = (path: string) => new URL(path, siteConfig.url).href;

  return [
    ...STATIC_PATHS.map((path) => ({
      url: url(path),
      changeFrequency:
        path === "/" || path === "/shop" ? ("daily" as const) : undefined,
      priority: path === "/" ? 1 : undefined,
    })),
    ...collections.map((c) => ({
      url: url(collectionHref(c.slug)),
      changeFrequency: "weekly" as const,
      images: c.image ? [new URL(c.image, siteConfig.url).href] : undefined,
    })),
    ...products.map((p) => ({
      url: url(productHref(p.slug)),
      changeFrequency: "weekly" as const,
      images: [new URL(p.image.src, siteConfig.url).href],
    })),
  ];
}
