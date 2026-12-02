import "server-only";

import { env } from "@/lib/env";

import { signReviewToken, verifyReviewToken } from "./review-token-core";

// Long enough to write a review after a lookup; Track Order gives a new one
// every time it loads.
const REVIEW_TOKEN_MS = 24 * 60 * 60 * 1000;

export function reviewToken(orderId: string, productId: string): string {
  return signReviewToken(
    orderId,
    productId,
    Date.now() + REVIEW_TOKEN_MS,
    env.INVOICE_LINK_SECRET,
  );
}

export function verifyReview(token: string) {
  return verifyReviewToken(token, env.INVOICE_LINK_SECRET);
}
