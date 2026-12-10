import { describe, expect, it } from "vitest";

import { signDocumentToken } from "@/lib/invoice-token-core";
import {
  signReviewLinkToken,
  verifyReviewLinkToken,
} from "@/lib/review-link-token-core";
import { signReviewToken, verifyReviewToken } from "@/lib/review-token-core";
import {
  linkReviewFormSchema,
  NEED_ONE_RATING,
} from "@/features/reviews/schemas";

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

describe("review links", () => {
  it("round-trips the order until it expires", () => {
    const token = signReviewLinkToken(ORDER, NOW + 60_000, SECRET);
    expect(verifyReviewLinkToken(token, SECRET, NOW)).toEqual({
      ok: true,
      orderId: ORDER,
    });
    expect(verifyReviewLinkToken(token, SECRET, NOW + 60_000).ok).toBe(false);
  });

  it("does not accept other tokens signed with the same secret", () => {
    const perProduct = signReviewToken(ORDER, PRODUCT, NOW + 60_000, SECRET);
    const doc = signDocumentToken(ORDER, "invoice", NOW + 60_000, SECRET);
    expect(verifyReviewLinkToken(perProduct, SECRET, NOW).ok).toBe(false);
    expect(verifyReviewLinkToken(doc, SECRET, NOW).ok).toBe(false);
    const link = signReviewLinkToken(ORDER, NOW + 60_000, SECRET);
    expect(verifyReviewToken(link, SECRET, NOW).ok).toBe(false);
  });
});

describe("review link form", () => {
  const card = (rating: number, body = "") => ({
    productId: PRODUCT as string | null,
    rating,
    body,
  });
  const form = (cards: ReturnType<typeof card>[]) =>
    linkReviewFormSchema.safeParse({ name: "Amaya", location: "", cards });

  it("needs at least one rated card", () => {
    const result = form([card(0), { ...card(0), productId: null }]);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(NEED_ONE_RATING);
  });

  it("asks for text on rated cards and stars on written ones", () => {
    expect(form([card(5, "Lovely, lasts all day.")]).success).toBe(true);
    expect(form([card(5, "short")]).error?.issues[0]?.path).toEqual([
      "cards",
      0,
      "body",
    ]);
    expect(
      form([card(5, "Lovely, lasts all day."), card(0, "No stars here")]).error
        ?.issues[0]?.path,
    ).toEqual(["cards", 1, "rating"]);
  });

  it("skips untouched cards", () => {
    expect(form([card(4, "Very nice oud scent."), card(0)]).success).toBe(true);
  });
});
