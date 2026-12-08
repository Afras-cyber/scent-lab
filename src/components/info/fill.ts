import { commerceConfig, productConfig, siteConfig } from "@/config";
import { fillMessage } from "@/lib/whatsapp/link";

const tokens = {
  business: siteConfig.documents.businessName,
  site: siteConfig.domain,
  whatsapp: siteConfig.contact.whatsapp.display,
  colombo: commerceConfig.deliveryEstimate.colombo,
  other: commerceConfig.deliveryEstimate.other,
  decantSize: productConfig.decantBadge.size,
  decantDetail: productConfig.decantBadge.detail,
};

/** Fills the `{token}`s used in `info.config.ts` texts. */
export function fillInfo(text: string, extra: Record<string, string> = {}) {
  return fillMessage(text, { ...tokens, ...extra });
}
