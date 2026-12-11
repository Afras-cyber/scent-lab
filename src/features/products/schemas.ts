import { z } from "zod";

import { productTypeSchema } from "@/config/schema";

export { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/image-types";

// One schema for the admin product form (React Hook Form) and the server
// action. `save_product` re-checks the same limits in Postgres.

export const GENDERS = ["men", "women", "unisex"] as const;
export const OCCASIONS = [
  "everyday",
  "office",
  "party",
  "wedding",
  "date-night",
  "festive",
] as const;
export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export const NOTE_TIERS = ["top", "heart", "base"] as const;

export const MAX_VARIANTS = 20;
export const MAX_IMAGES = 10;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** "Oud Royale – 12ml!" → "oud-royale-12ml". */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/, "");
}

const text = (max: number) =>
  z.string().trim().max(max, `Use at most ${max} characters`);
const level = z.number().int().min(1).max(5).nullable();
const rupees = z
  .number({ error: "Enter an amount in rupees" })
  .int("Whole rupees only")
  .min(0, "Can't be negative")
  .max(10_000_000);

export const variantSchema = z
  .object({
    id: z.uuid().optional(),
    label: z.string().trim().min(1, "Enter the size").max(60),
    sku: text(40),
    price: rupees,
    compareAt: rupees.nullable(),
    stock: z
      .number({ error: "Enter the stock" })
      .int("Whole numbers only")
      .min(0, "Can't be negative")
      .max(100_000),
    /** The stock when the form loaded; the server applies the difference. */
    stockSeen: z.number().int().optional(),
    isActive: z.boolean(),
  })
  .refine((v) => v.compareAt === null || v.compareAt >= v.price, {
    path: ["compareAt"],
    message: "Must be at least the price",
  });

export const productFormSchema = z.object({
  name: z.string().trim().min(2, "Enter the product name").max(120),
  slug: z
    .string()
    .trim()
    .min(1, "Enter a URL name")
    .max(120)
    .regex(SLUG, "Lowercase letters, numbers and dashes only"),
  shortDescription: text(300),
  description: text(5000),
  productType: productTypeSchema,
  gender: z.enum(GENDERS).or(z.literal("")),
  occasions: z.array(z.enum(OCCASIONS)),
  concentration: text(60),
  longevity: text(60),
  projection: level,
  sweetness: level,
  freshness: level,
  seasons: z.array(z.enum(SEASONS)),
  scentStory: text(2000),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  variants: z
    .array(variantSchema)
    .min(1, "Add at least one size")
    .max(MAX_VARIANTS),
  collectionIds: z.array(z.uuid()),
  notes: z
    .array(
      z.object({
        noteId: z.uuid(),
        tier: z.enum(NOTE_TIERS).or(z.literal("")),
      }),
    )
    .max(30)
    .refine((n) => new Set(n.map((x) => x.noteId)).size === n.length, {
      message: "Each note once",
    }),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

/** A new product: one empty size, active, not featured. */
export const EMPTY_PRODUCT: ProductFormValues = {
  name: "",
  slug: "",
  shortDescription: "",
  description: "",
  productType: "full_bottle",
  gender: "",
  occasions: [],
  concentration: "",
  longevity: "",
  projection: null,
  sweetness: null,
  freshness: null,
  seasons: [],
  scentStory: "",
  isActive: true,
  isFeatured: false,
  variants: [
    {
      label: "",
      sku: "",
      price: 0,
      compareAt: null,
      stock: 0,
      isActive: true,
    },
  ],
  collectionIds: [],
  notes: [],
};

export const saveProductSchema = productFormSchema.extend({
  /** Missing for a new product. */
  id: z.uuid().optional(),
});

export type SaveProductInput = z.infer<typeof saveProductSchema>;

export const PRODUCT_ACTION_ERRORS = [
  "INVALID_INPUT",
  "PRODUCT_NOT_FOUND",
  "SLUG_TAKEN",
  "SKU_TAKEN",
  "STOCK_CONFLICT",
  "PRODUCT_IN_USE",
  "IMAGE_INVALID",
  "IMAGE_LIMIT",
  "SERVER_ERROR",
] as const;
export type ProductActionError = (typeof PRODUCT_ACTION_ERRORS)[number];

export type ProductActionResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: ProductActionError };

// Admin product list (?q=&status=&page=).
export const productListParamsSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  status: z.enum(["active", "archived"]).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type ProductListParams = z.infer<typeof productListParamsSchema>;

export function parseProductListParams(
  raw: Record<string, string | string[] | undefined>,
): ProductListParams {
  const first = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;
  return productListParamsSchema.parse({
    q: first(raw.q) || undefined,
    status: first(raw.status),
    page: first(raw.page),
  });
}
