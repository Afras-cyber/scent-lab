import { describe, expect, it } from "vitest";

import { signDocumentToken } from "@/lib/invoice-token-core";
import { signReviewToken, verifyReviewToken } from "@/lib/review-token-core";

const SECRET = "test-secret-at-least-32-characters-long!";
const ORDER = "2038cfcd-2378-4721-ba62-7c2f5779507d";
const PRODUCT = "61b68fe6-21ba-405c-a0f0-89233764ea22";
const NOW = 1_800_000_000_000;

describe("review tokens", () => {
  it("round-trips the order and product", () => {
    const token = signReviewToken(ORDER, PRODUCT, NOW + 60_000, SECRET);
    expect(verifyReviewToken(token, SECRET, NOW)).toEqual({
      ok: true,
      orderId: ORDER,
      productId: PRODUCT,
    });
  });

  it("rejects expired, tampered and foreign tokens", () => {
    const token = signReviewToken(ORDER, PRODUCT, NOW + 60_000, SECRET);
    expect(verifyReviewToken(token, SECRET, NOW + 60_000).ok).toBe(false);
    expect(
      verifyReviewToken(token, "another-secret-of-32-characters!!", NOW).ok,
    ).toBe(false);
    const [body, sig] = token.split(".");
    const swapped = Buffer.from(
      JSON.stringify({ o: ORDER, p: ORDER, e: (NOW + 60_000) / 1000 }),
    ).toString("base64url");
    expect(verifyReviewToken(`${swapped}.${sig}`, SECRET, NOW).ok).toBe(false);
    expect(verifyReviewToken(`${body}.${sig}.x`, SECRET, NOW).ok).toBe(false);
  });

  it("does not accept an invoice link token", () => {
    const doc = signDocumentToken(ORDER, "invoice", NOW + 60_000, SECRET);
    expect(verifyReviewToken(doc, SECRET, NOW).ok).toBe(false);
  });
});
