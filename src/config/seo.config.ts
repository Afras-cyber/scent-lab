import type { SeoConfig } from "./schema";

export const seoConfig = {
  titleTemplate: "%s · AYAD",
  defaultTitle: "AYAD — Oud, Attar & Arabic Perfumes in Sri Lanka",
  // Shown when a page is shared (WhatsApp, Facebook, X). Product pages use
  // their own photo instead.
  ogImage: {
    alt: "AYAD: oud, attar and Arabic perfumes in Sri Lanka",
    line: "Oud · Attar · Arabic perfumes · Sri Lanka",
    // The card's photo (public/, 620 × 344): the bottles from the left of
    // the client banner (docs/brand/website_banner.jpeg), cropped above its
    // printed prices and sizes.
    photo: "/images/web/og-photo.jpg",
  },
  // Search descriptions built when a product or collection has none of its
  // own. {name}, {gender} ("men's " / "women's " / "unisex " or empty),
  // {notes} (" with saffron, rose and oud notes" or empty), {price} and
  // {count}.
  descriptions: {
    product: "{name}: a long-lasting {gender}perfume{notes}.",
    productPrice: "{from}{price}, island-wide delivery in Sri Lanka.",
    from: "From ",
    gender: { men: "men's ", women: "women's ", unisex: "unisex " },
    notes: " with {list} notes",
    and: "and",
    collection:
      "Shop {count} {name} perfumes at AYAD from {price}. Island-wide delivery in Sri Lanka, cash on delivery or bank transfer.",
    // After a collection's own description.
    collectionSuffix:
      "{count} perfumes from {price}, island-wide delivery in Sri Lanka.",
    // A collection with no products in stock yet.
    collectionEmpty:
      "{name} perfumes from AYAD. Island-wide delivery in Sri Lanka, cash on delivery or bank transfer.",
  },
  twitterHandle: "",
  // Paste the code from Search Console (Settings → Ownership verification →
  // HTML tag) to verify the site; DNS verification needs nothing here.
  googleSiteVerification: "",
  noIndexPaths: [
    "/admin",
    "/api",
    "/checkout",
    "/cart",
    "/order-success",
    "/review",
  ],
} as const satisfies SeoConfig;
