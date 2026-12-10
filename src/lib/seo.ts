import type { Metadata } from "next";

import { seoConfig, siteConfig } from "@/config";

type OpenGraph = NonNullable<Metadata["openGraph"]>;

/** Site-wide Open Graph fields. */
export const baseOpenGraph = {
  type: "website",
  siteName: siteConfig.name,
  locale: siteConfig.locale.replace("-", "_"),
} as const;

/** The brand card from app/opengraph-image.tsx. */
export const defaultOgImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: seoConfig.ogImage.alt,
};

/**
 * A page's Open Graph data with the site fields kept. Next merges metadata
 * shallowly, so a page that sets `openGraph` would otherwise drop the root
 * layout's siteName, locale and type, and the opengraph-image card too.
 *
 * A segment with its own opengraph-image file passes `ownImage: true`: Next
 * uses that file only when `openGraph` has no `images` key at all (even
 * `images: undefined` hides it).
 */
export function openGraph(
  page: OpenGraph,
  { ownImage = false }: { ownImage?: boolean } = {},
): OpenGraph {
  return {
    ...baseOpenGraph,
    ...(ownImage ? {} : { images: [defaultOgImage] }),
    ...page,
  } as OpenGraph;
}

/** Description for search results: whitespace collapsed, cut on a word at ~155 characters. */
export function metaDescription(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, "")}…`;
}
