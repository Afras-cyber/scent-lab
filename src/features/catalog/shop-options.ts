// Shop sort and filter values. Kept out of schemas.ts (which imports Zod) so
// client components can use them without adding Zod to the page.

export const SHOP_SORTS = [
  "featured",
  "trending",
  "newest",
  "price-asc",
  "price-desc",
  "rating",
] as const;
export type ShopSort = (typeof SHOP_SORTS)[number];

export const GENDERS = ["men", "women", "unisex"] as const;
