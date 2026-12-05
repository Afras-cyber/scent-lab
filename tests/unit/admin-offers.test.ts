import { describe, expect, it } from "vitest";

import {
  EMPTY_OFFER,
  offerCoverage,
  offerFormSchema,
  offerStatus,
  type OfferProductOption,
} from "@/features/offers/schemas";

const C1 = "00000000-0000-4000-8000-0000000000c1";
const C2 = "00000000-0000-4000-8000-0000000000c2";
const P1 = "00000000-0000-4000-8000-0000000000a1";
const P2 = "00000000-0000-4000-8000-0000000000a2";
const P3 = "00000000-0000-4000-8000-0000000000a3";

describe("offerFormSchema", () => {
  const valid = {
    ...EMPTY_OFFER,
    title: "Avurudu Sale",
    slug: "avurudu-sale",
    endsAt: "2026-12-20T23:59",
  };

  it("accepts a complete offer", () => {
    expect(offerFormSchema.safeParse(valid).success).toBe(true);
  });

  it("keeps percent discounts at 90% or less", () => {
    const r = offerFormSchema.safeParse({ ...valid, discountValue: 91 });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["discountValue"]);
    expect(
      offerFormSchema.safeParse({
        ...valid,
        discountType: "fixed",
        discountValue: 1500,
      }).success,
    ).toBe(true);
  });

  it("rejects an empty discount (NaN from a cleared number input)", () => {
    expect(
      offerFormSchema.safeParse({ ...valid, discountValue: Number.NaN })
        .success,
    ).toBe(false);
  });

  it("needs a pick for collection and product offers", () => {
    const collections = offerFormSchema.safeParse({
      ...valid,
      scope: "collections",
      productIds: [P1],
    });
    expect(collections.error?.issues[0]?.path).toEqual(["collectionIds"]);
    expect(
      offerFormSchema.safeParse({
        ...valid,
        scope: "products",
        productIds: [P1],
      }).success,
    ).toBe(true);
  });

  it("needs an end after the start", () => {
    expect(offerFormSchema.safeParse({ ...valid, endsAt: "" }).success).toBe(
      false,
    );
    const r = offerFormSchema.safeParse({
      ...valid,
      startsAt: "2026-12-21T00:00",
    });
    expect(r.error?.issues[0]?.path).toEqual(["endsAt"]);
  });

  it("checks the URL name like the offers table", () => {
    expect(
      offerFormSchema.safeParse({ ...valid, slug: "Avurudu Sale" }).success,
    ).toBe(false);
    expect(
      offerFormSchema.safeParse({ ...valid, slug: "a".repeat(81) }).success,
    ).toBe(false);
  });
});

describe("offerStatus", () => {
  const now = new Date("2026-12-05T10:00:00Z");
  const base = {
    isActive: true,
    startsAt: null,
    endsAt: "2026-12-10T00:00:00Z",
  };

  it("mirrors offer_is_live", () => {
    expect(offerStatus(base, now)).toBe("live");
    expect(offerStatus({ ...base, isActive: false }, now)).toBe("off");
    expect(
      offerStatus({ ...base, startsAt: "2026-12-06T00:00:00Z" }, now),
    ).toBe("scheduled");
    // Ends exactly now: no longer live (ends_at > now).
    expect(offerStatus({ ...base, endsAt: now.toISOString() }, now)).toBe(
      "ended",
    );
  });
});

describe("offerCoverage", () => {
  const products: OfferProductOption[] = [
    {
      id: P1,
      name: "Oud",
      isActive: true,
      collectionIds: [C1],
      minPrice: 4500,
    },
    {
      id: P2,
      name: "Rose",
      isActive: true,
      collectionIds: [C2],
      minPrice: 2900,
    },
    // Archived products are never discounted.
    {
      id: P3,
      name: "Old",
      isActive: false,
      collectionIds: [C1],
      minPrice: 900,
    },
  ];

  it("counts active products and their lowest price", () => {
    expect(
      offerCoverage(
        { scope: "all", collectionIds: [], productIds: [] },
        products,
      ),
    ).toEqual({ count: 2, minPrice: 2900 });
    expect(
      offerCoverage(
        { scope: "collections", collectionIds: [C1], productIds: [P2] },
        products,
      ),
    ).toEqual({ count: 1, minPrice: 4500 });
    expect(
      offerCoverage(
        { scope: "products", collectionIds: [C2], productIds: [P3] },
        products,
      ),
    ).toEqual({ count: 0, minPrice: null });
  });
});
