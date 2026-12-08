import { describe, expect, it } from "vitest";

import {
  collectionDescription,
  productDescription,
} from "@/features/catalog/seo";
import { metaDescription } from "@/lib/seo";

const note = (name: string) => ({ slug: name.toLowerCase(), name });

function product(
  overrides: Partial<Parameters<typeof productDescription>[0]> = {},
) {
  return {
    name: "Midnight Saffron",
    shortDescription: null,
    gender: "unisex" as const,
    notes: [note("Oud"), note("Amber")],
    price: 2490,
    variantCount: 1,
    profile: {
      pyramid: { top: [note("Saffron"), note("Rose")], heart: [], base: [] },
    },
    ...overrides,
  };
}

describe("metaDescription", () => {
  it("keeps short text and collapses whitespace", () => {
    expect(metaDescription("  Rich   oud\nnotes. ")).toBe("Rich oud notes.");
  });

  it("cuts long text on a word with an ellipsis", () => {
    const text = "word ".repeat(60);
    const out = metaDescription(text);
    expect(out.length).toBeLessThanOrEqual(155);
    expect(out.endsWith("word…")).toBe(true);
  });
});

describe("productDescription", () => {
  it("builds a sentence from gender and top notes, with the price", () => {
    expect(productDescription(product())).toBe(
      "Midnight Saffron: a long-lasting unisex perfume with saffron and rose notes. Rs 2,490, island-wide delivery in Sri Lanka.",
    );
  });

  it("falls back to the notes list and says From for several sizes", () => {
    const out = productDescription(
      product({
        gender: null,
        variantCount: 2,
        profile: { pyramid: { top: [], heart: [], base: [] } },
      }),
    );
    expect(out).toBe(
      "Midnight Saffron: a long-lasting perfume with oud and amber notes. From Rs 2,490, island-wide delivery in Sri Lanka.",
    );
  });

  it("prefers the short description", () => {
    expect(
      productDescription(
        product({ shortDescription: "Saffron over dark oud" }),
      ),
    ).toBe(
      "Saffron over dark oud. Rs 2,490, island-wide delivery in Sri Lanka.",
    );
  });
});

describe("collectionDescription", () => {
  it("adds count and starting price after the collection's text", () => {
    expect(
      collectionDescription("Oud", "Deep, smoky oud.", {
        count: 12,
        minPrice: 1990,
      }),
    ).toBe(
      "Deep, smoky oud. 12 perfumes from Rs 1,990, island-wide delivery in Sri Lanka.",
    );
  });

  it("builds a sentence when there is no description", () => {
    expect(
      collectionDescription("Oud", null, { count: 3, minPrice: 990 }),
    ).toBe(
      "Shop 3 Oud perfumes at AYAD from Rs 990. Island-wide delivery in Sri Lanka, cash on delivery or bank transfer.",
    );
  });

  it("never prints an empty count or price", () => {
    expect(collectionDescription("Gift Sets", null, undefined)).toBe(
      "Gift Sets perfumes from AYAD. Island-wide delivery in Sri Lanka, cash on delivery or bank transfer.",
    );
  });
});
