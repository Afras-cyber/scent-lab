import { describe, expect, it, vi } from "vitest";

import { filterProducts } from "@/features/catalog/filter";
import { toProductCard, toProductDetail } from "@/features/catalog/mappers";
import {
  countActiveFilters,
  parseShopFilters,
} from "@/features/catalog/schemas";
import type { ProductRow } from "@/features/catalog/types";
import { formatCountdown } from "@/features/offers/countdown";
import { offerBadge, offerHref } from "@/features/offers/display";
import { offerCloseKey, offerHiddenCss } from "@/features/offers/dismiss";
import {
  bestOfferPrice,
  offerApply,
  wasPrice,
} from "@/features/offers/pricing";
import type { LiveOffer } from "@/features/offers/types";

vi.mock("@/lib/public-env", () => ({
  publicEnv: { NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321/" },
}));

function offer(overrides: Partial<LiveOffer>): LiveOffer {
  return {
    id: overrides.slug ?? "o",
    slug: "o",
    title: "Offer",
    discountType: "percent",
    discountValue: 10,
    scope: "all",
    startsAt: null,
    endsAt: "2026-12-12T00:00:00Z",
    showInBar: true,
    updatedAt: "2026-12-05T00:00:00Z",
    productIds: null,
    collectionSlugs: [],
    ...overrides,
  };
}

// Same cases as supabase/tests/database/10_offers.test.sql: Oud Royale
// (p-royale: 1,490 / 2,490, Oud collection), White Musk (p-musk: 990).
const oudTen = offer({
  slug: "oud-ten",
  title: "Oud ten",
  scope: "collections",
  productIds: ["p-royale"],
});
const musk500 = offer({
  slug: "musk-500",
  discountType: "fixed",
  discountValue: 500,
  scope: "products",
  productIds: ["p-musk"],
});
const allTwenty = offer({ slug: "all-twenty", discountValue: 20 });

describe("offerApply", () => {
  it("takes a percent off, rounding half up to whole rupees", () => {
    expect(offerApply(oudTen, 2490)).toBe(2241);
    expect(offerApply(oudTen, 1490)).toBe(1341);
    // 1,345 × 0.85 = 1,143.25; 1,350 × 0.85 = 1,147.5 → 1,148.
    expect(offerApply(offer({ discountValue: 15 }), 1345)).toBe(1143);
    expect(offerApply(offer({ discountValue: 15 }), 1350)).toBe(1148);
  });

  it("takes a fixed amount off, never making an item free", () => {
    expect(offerApply(musk500, 990)).toBe(490);
    expect(offerApply({ ...musk500, discountValue: 990 }, 990)).toBeNull();
    expect(offerApply({ ...musk500, discountValue: 1000 }, 990)).toBeNull();
  });

  it("returns null when rounding leaves the price unchanged", () => {
    expect(offerApply(offer({ discountValue: 1 }), 10)).toBeNull();
  });
});

describe("bestOfferPrice", () => {
  it("leaves uncovered products at the list price", () => {
    expect(bestOfferPrice(990, "p-musk", [oudTen])).toEqual({
      price: 990,
      offer: null,
    });
  });

  it("picks the lowest price; offers never stack", () => {
    const offers = [oudTen, musk500, allTwenty];
    expect(bestOfferPrice(2490, "p-royale", offers)).toEqual({
      price: 1992,
      offer: allTwenty,
    });
    expect(bestOfferPrice(990, "p-musk", offers)).toEqual({
      price: 490,
      offer: musk500,
    });
  });

  it("gives ties to the higher priority (earlier) offer", () => {
    const royale249 = offer({
      slug: "royale-249",
      discountType: "fixed",
      discountValue: 249,
      scope: "products",
      productIds: ["p-royale"],
    });
    expect(bestOfferPrice(2490, "p-royale", [royale249, oudTen]).offer).toBe(
      royale249,
    );
  });
});

describe("wasPrice", () => {
  it("shows the higher of the list price and compare-at", () => {
    expect(wasPrice(2490, 2990, 2241)).toBe(2990);
    expect(wasPrice(2490, null, 2241)).toBe(2490);
    expect(wasPrice(2490, null, 2490)).toBeNull();
  });
});

function row(overrides: Partial<ProductRow> = {}): ProductRow {
  return {
    id: "p-royale",
    slug: "oud-royale",
    name: "Oud Royale",
    short_description: null,
    gender: "unisex",
    occasions: [],
    is_featured: false,
    rating_avg: 0,
    rating_count: 0,
    created_at: "2026-11-01T00:00:00Z",
    product_variants: [
      {
        id: "v12",
        label: "12ml",
        price_lkr: 2490,
        compare_at_lkr: 2990,
        stock: 25,
        sort_order: 2,
      },
      {
        id: "v6",
        label: "6ml",
        price_lkr: 1490,
        compare_at_lkr: null,
        stock: 40,
        sort_order: 1,
      },
    ],
    product_images: [],
    product_notes: [],
    product_collections: [],
    ...overrides,
  };
}

describe("catalog with offers", () => {
  it("prices the card from the cheapest offered variant", () => {
    const card = toProductCard(row(), [oudTen])!;
    expect(card).toMatchObject({
      defaultVariantId: "v6",
      price: 1341,
      compareAt: 1490,
      onSale: true,
      offerSlugs: ["oud-ten"],
    });
    expect(card.offer).toEqual({
      id: "oud-ten",
      slug: "oud-ten",
      title: "Oud ten",
      endsAt: oudTen.endsAt,
    });
  });

  it("prices every variant on the product page", () => {
    const detail = toProductDetail(row(), [oudTen])!;
    expect(
      detail.variants.map((v) => [v.id, v.price, v.compareAt, v.offer?.slug]),
    ).toEqual([
      ["v6", 1341, 1490, "oud-ten"],
      ["v12", 2241, 2990, "oud-ten"],
    ]);
  });

  it("keeps compare-at prices when no offer applies", () => {
    const card = toProductCard(row({ id: "p-other" }), [oudTen])!;
    expect(card).toMatchObject({
      price: 1490,
      compareAt: null,
      offer: null,
      offerSlugs: [],
    });
  });

  it("lists an offer that covers the product even when another wins", () => {
    expect(toProductCard(row(), [allTwenty, oudTen])!.offerSlugs).toEqual([
      "all-twenty",
      "oud-ten",
    ]);
  });
});

describe("offer filter", () => {
  it("parses ?offer= and counts it", () => {
    const filters = parseShopFilters({ offer: "oud-ten" });
    expect(filters.offer).toBe("oud-ten");
    expect(countActiveFilters(filters)).toBe(1);
    expect(parseShopFilters({ offer: "Bad Slug" }).offer).toBeUndefined();
  });

  it("keeps the products an offer lowers", () => {
    const products = [
      toProductCard(row(), [oudTen])!,
      toProductCard(row({ id: "p-other", slug: "other" }), [oudTen])!,
    ];
    expect(
      filterProducts(products, { offer: "oud-ten" }).map((p) => p.slug),
    ).toEqual(["oud-royale"]);
  });
});

describe("formatCountdown", () => {
  const end = "2026-12-12T00:00:00Z";
  const before = (s: number) => Date.parse(end) - s * 1000;

  it("shows days, hours and minutes from a day out", () => {
    expect(formatCountdown(end, before(2 * 86_400 + 3600 + 59))).toBe(
      "2d 01h 00m",
    );
  });

  it("shows hours, minutes and seconds in the last day", () => {
    expect(formatCountdown(end, before(3600 + 20 * 60 + 5))).toBe(
      "01h 20m 05s",
    );
    expect(formatCountdown(end, before(1))).toBe("00h 00m 01s");
  });

  it("returns null once the offer has ended", () => {
    expect(formatCountdown(end, before(0))).toBeNull();
    expect(formatCountdown(end, before(-5))).toBeNull();
  });
});

describe("offer bar", () => {
  it("labels the pill by discount type", () => {
    expect(offerBadge(oudTen)).toBe("10% OFF");
    expect(offerBadge(musk500)).toBe("Rs 500 OFF");
  });

  it("links one collection to its page, anything else to the shop", () => {
    expect(offerHref({ ...oudTen, collectionSlugs: ["oud"] })).toBe(
      "/collections/oud",
    );
    expect(
      offerHref({ ...oudTen, collectionSlugs: ["oud", "attar-oils"] }),
    ).toBe("/shop?offer=oud-ten");
    expect(offerHref(allTwenty)).toBe("/shop?offer=all-twenty");
  });

  it("keys closing to the offer version, so an edit shows it again", () => {
    expect(offerCloseKey(oudTen)).toBe("oud-ten:2026-12-05T00:00:00Z");
    expect(offerHiddenCss("a:b")).toBe(
      'html[data-offer-closed="a:b"] [data-offer-bar]{display:none}',
    );
  });
});
