import { describe, expect, it } from "vitest";

import {
  collectionFormSchema,
  EMPTY_COLLECTION,
  saveCollectionSchema,
} from "@/features/collections/schemas";
import { isUploadableImage } from "@/lib/image-types";

describe("collectionFormSchema", () => {
  const valid = { ...EMPTY_COLLECTION, name: "Oud", slug: "oud" };

  it("accepts a minimal collection and trims text", () => {
    const result = collectionFormSchema.safeParse({
      ...valid,
      name: "  Oud  ",
      description: " Smoky. ",
    });
    expect(result.data).toMatchObject({ name: "Oud", description: "Smoky." });
  });

  it("rejects bad slugs, short names and long descriptions", () => {
    expect(
      collectionFormSchema.safeParse({ ...valid, slug: "Oud Oils" }).success,
    ).toBe(false);
    expect(
      collectionFormSchema.safeParse({ ...valid, name: "O" }).success,
    ).toBe(false);
    expect(
      collectionFormSchema.safeParse({
        ...valid,
        description: "x".repeat(301),
      }).success,
    ).toBe(false);
  });

  it("takes an optional uuid when saving", () => {
    expect(saveCollectionSchema.safeParse(valid).success).toBe(true);
    expect(saveCollectionSchema.safeParse({ ...valid, id: "1" }).success).toBe(
      false,
    );
  });
});

describe("isUploadableImage", () => {
  const file = (size: number, type: string) =>
    new File([new Uint8Array(size)], "photo", { type });

  it("accepts web images up to 5 MB", () => {
    expect(isUploadableImage(file(10, "image/webp"))).toBe(true);
    expect(isUploadableImage(file(5 * 1024 * 1024, "image/jpeg"))).toBe(true);
  });

  it("rejects empty, oversized and other files", () => {
    expect(isUploadableImage(file(0, "image/png"))).toBe(false);
    expect(isUploadableImage(file(5 * 1024 * 1024 + 1, "image/png"))).toBe(
      false,
    );
    expect(isUploadableImage(file(10, "image/gif"))).toBe(false);
    expect(isUploadableImage("photo.png")).toBe(false);
  });
});
