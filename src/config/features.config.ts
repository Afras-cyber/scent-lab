import type { FeaturesConfig } from "./schema";

export const featuresConfig = {
  darkMode: true,
  reviews: true,
  newsletter: true,
  // Off for v1. To turn on: set this to true and add the Cloudflare keys.
  turnstile: false,
} as const satisfies FeaturesConfig;
