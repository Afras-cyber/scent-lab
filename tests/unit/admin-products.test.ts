import { describe, expect, it } from "vitest";

import {
  EMPTY_PRODUCT,
  productFormSchema,
  slugify,
} from "@/features/products/schemas";

describe("slugify", () => {
  it("makes URL names from product names", () => {
    expect(slugify("Oud Royale – 12ml!")).toBe("oud-royale-12ml");
    expect(slugify("  Café  Musk ")).toBe("cafe-musk");
    expect(slugify("---")).toBe("");
  });
});

describe("productFormSchema", () => {
  const valid = {
    ...EMPTY_PRODUCT,
    name: "Oud Noir",
    slug: "oud-noir",
    variants: [{ ...EMPTY_PRODUCT.variants[0]!, label: "6ml", price: 1490 }],
  };

  it("accepts a minimal product", () => {
    expect(productFormSchema.safeParse(valid).success).toBe(true);
  });

  it("needs the sale price at or under the old price", () => {
    const result = productFormSchema.safeParse({
      ...valid,
      variants: [{ ...valid.variants[0]!, compareAt: 1000 }],
    });
    expect(result.error?.issues[0]?.path).toEqual(["variants", 0, "compareAt"]);
  });

  it("rejects bad slugs, no sizes and repeated notes", () => {
    expect(
      productFormSchema.safeParse({ ...valid, slug: "Oud Noir" }).success,
    ).toBe(false);
    expect(
      productFormSchema.safeParse({ ...valid, variants: [] }).success,
    ).toBe(false);
    const note = {
      noteId: "2038cfcd-2378-4721-ba62-7c2f5779507d",
      tier: "" as const,
    };
    expect(
      productFormSchema.safeParse({ ...valid, notes: [note, note] }).success,
    ).toBe(false);
  });
});
