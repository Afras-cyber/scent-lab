import { adminConfig } from "./admin.config";
import { checkoutConfig } from "./checkout.config";
import { collectionsConfig } from "./collections.config";
import { comingSoonConfig } from "./coming-soon.config";
import { commerceConfig } from "./commerce.config";
import { documentsConfig } from "./documents.config";
import { errorsConfig } from "./errors.config";
import { featuresConfig } from "./features.config";
import { homeConfig } from "./home.config";
import { infoConfig } from "./info.config";
import { legalConfig } from "./legal.config";
import { navigationConfig } from "./navigation.config";
import { offersConfig } from "./offers.config";
import { productConfig } from "./product.config";
import { reviewsConfig } from "./reviews.config";
import { validateConfig } from "./schema";
import { searchConfig } from "./search.config";
import { seoConfig } from "./seo.config";
import { shopConfig } from "./shop.config";
import { siteConfig } from "./site.config";
import { trackConfig } from "./track.config";
import { whatsappConfig } from "./whatsapp.config";

// Relative imports only: next.config.ts loads this file outside the app bundle.

export const allConfigs = {
  site: siteConfig,
  commerce: commerceConfig,
  whatsapp: whatsappConfig,
  navigation: navigationConfig,
  seo: seoConfig,
  features: featuresConfig,
  home: homeConfig,
  shop: shopConfig,
  search: searchConfig,
  collections: collectionsConfig,
  product: productConfig,
  checkout: checkoutConfig,
  track: trackConfig,
  reviews: reviewsConfig,
  offers: offersConfig,
  errors: errorsConfig,
  comingSoon: comingSoonConfig,
  documents: documentsConfig,
  admin: adminConfig,
  legal: legalConfig,
  info: infoConfig,
};

/** Throws when any config is invalid, or (strict) still has placeholders. */
export function assertConfigReady({ strict }: { strict: boolean }) {
  const problems = validateConfig(allConfigs, { strict });
  if (problems.length > 0) {
    throw new Error(
      `src/config is not ready${strict ? " for production" : ""}:\n${problems.map((p) => `  - ${p}`).join("\n")}` +
        (strict
          ? "\n\nSet ALLOW_CONFIG_PLACEHOLDERS=true to build anyway (CI and previews only)."
          : ""),
    );
  }
}
