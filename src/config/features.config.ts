import type { FeaturesConfig } from "./schema";

export const featuresConfig = {
  darkMode: true,
  reviews: true,
  newsletter: false,
  // First-visit greeting (components/layout/welcome-dialog.tsx).
  welcome: true,
  // Off for v1. To turn on: set this to true and add the Cloudflare keys.
  turnstile: false,
  // Falling snow over the storefront (components/layout/season-snow.tsx)
  // between these times, Sri Lanka time; it stops by itself after `until`.
  snow: {
    enabled: true,
    from: "2026-12-01T00:00:00+05:30",
    until: "2027-01-07T00:00:00+05:30",
  },
} as const satisfies FeaturesConfig;
