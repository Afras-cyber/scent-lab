import type { SeoConfig } from "./schema";

export const seoConfig = {
  titleTemplate: "%s · AYAD",
  defaultTitle: "AYAD — Oud, Attar & Arabic Perfumes in Sri Lanka",
  // Shown when a page is shared (WhatsApp, Facebook, X). Product pages use
  // their own photo instead.
  ogImage: {
    alt: "AYAD: oud, attar and Arabic perfumes in Sri Lanka",
    line: "Oud · Attar · Arabic perfumes · Sri Lanka",
  },
  twitterHandle: "",
  // Paste the code from Search Console (Settings → Ownership verification →
  // HTML tag) to verify the site; DNS verification needs nothing here.
  googleSiteVerification: "",
  noIndexPaths: ["/admin", "/api", "/checkout", "/cart", "/order-success"],
} as const satisfies SeoConfig;
