import "server-only";

import { commerceConfig } from "@/config";
import { env } from "@/lib/env";

import {
  signReviewLinkToken,
  verifyReviewLinkToken,
} from "./review-link-token-core";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Site-relative link to the review page of `orderId`, valid for
 * `commerceConfig.reviewLinkDays`. A new link every call; WhatsApp texts make
 * it absolute with `siteConfig.url`.
 */
export function reviewLinkUrl(orderId: string): string {
  const expiresAt = Date.now() + commerceConfig.reviewLinkDays * DAY_MS;
  return `/review/${signReviewLinkToken(orderId, expiresAt, env.INVOICE_LINK_SECRET)}`;
}

export function verifyReviewLink(token: string) {
  return verifyReviewLinkToken(token, env.INVOICE_LINK_SECRET);
}
