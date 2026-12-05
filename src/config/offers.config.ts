import type { OffersConfig } from "./schema";

// Copy for offers: the storefront offer bar and the countdown on the
// product page. {time} is the countdown, e.g. "2d 01h 00m" or "01h 20m 05s".
export const offersConfig = {
  // The bar's pill. {value}: the percent, or the rupee amount as "Rs 500".
  badge: { percent: "{value}% OFF", fixed: "{value} OFF" },
  endsIn: "Ends in {time}",
  shopNow: "Shop now",
  close: "Close offer",
  // Product page, under the price. {offer}: the offer's title.
  productEndsIn: "{offer} ends in {time}",
} as const satisfies OffersConfig;
