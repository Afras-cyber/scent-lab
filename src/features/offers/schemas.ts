import { z } from "zod";

import { colomboDateTime } from "@/lib/colombo-time";

// One schema for the admin offer form (React Hook Form) and the server
// action, which hands the values to save_offer. The rules repeat the offers
// table's checks so staff see them on the field, not as a failed save.

export const DISCOUNT_TYPES = ["percent", "fixed"] as const;
export const OFFER_SCOPES = ["all", "collections", "products"] as const;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const offerFormSchema = z
  .object({
    title: z.string().trim().min(2, "Enter a name for this offer").max(80),
    slug: z
      .string()
      .trim()
      .min(1, "Enter a URL name")
      .max(80)
      .regex(SLUG, "Lowercase letters, numbers and dashes only"),
    discountType: z.enum(DISCOUNT_TYPES),
    discountValue: z
      .number({ error: "Enter the discount" })
      .int("Use a whole number")
      .min(1, "Enter the discount"),
    scope: z.enum(OFFER_SCOPES),
    collectionIds: z.array(z.uuid()),
    productIds: z.array(z.uuid()),
    isActive: z.boolean(),
    showInBar: z.boolean(),
    startsAt: colomboDateTime.or(z.literal("")),
    endsAt: colomboDateTime,
  })
  .refine((v) => v.discountType !== "percent" || v.discountValue <= 90, {
    path: ["discountValue"],
    message: "At most 90%",
  })
  .refine((v) => v.scope !== "collections" || v.collectionIds.length > 0, {
    path: ["collectionIds"],
    message: "Pick at least one collection",
  })
  .refine((v) => v.scope !== "products" || v.productIds.length > 0, {
    path: ["productIds"],
    message: "Pick at least one product",
  })
  .refine((v) => !v.startsAt || v.endsAt > v.startsAt, {
    path: ["endsAt"],
    message: "Must be after the start",
  });

export type OfferFormValues = z.infer<typeof offerFormSchema>;

export const EMPTY_OFFER: OfferFormValues = {
  title: "",
  slug: "",
  discountType: "percent",
  discountValue: 10,
  scope: "all",
  collectionIds: [],
  productIds: [],
  isActive: true,
  showInBar: true,
  startsAt: "",
  endsAt: "",
};

export const saveOfferSchema = offerFormSchema.and(
  z.object({
    /** Missing for a new offer. */
    id: z.uuid().optional(),
  }),
);

export type SaveOfferInput = z.infer<typeof saveOfferSchema>;

export type OfferStatus = "live" | "scheduled" | "ended" | "off";

/** Mirrors offer_is_live: on, started (or no start) and not yet ended. */
export function offerStatus(
  offer: { isActive: boolean; startsAt: string | null; endsAt: string },
  now: Date,
): OfferStatus {
  if (!offer.isActive) return "off";
  if (new Date(offer.endsAt) <= now) return "ended";
  if (offer.startsAt && new Date(offer.startsAt) > now) return "scheduled";
  return "live";
}

/** A product as the offer form needs it to count what an offer covers. */
export type OfferProductOption = {
  id: string;
  name: string;
  isActive: boolean;
  collectionIds: string[];
  /** Lowest active size price; null when no size is on sale. */
  minPrice: number | null;
};

/**
 * Active products the offer covers, as offer_covers decides, and the lowest
 * price among them (a fixed discount must stay below it).
 */
export function offerCoverage(
  values: Pick<OfferFormValues, "scope" | "collectionIds" | "productIds">,
  products: readonly OfferProductOption[],
): { count: number; minPrice: number | null } {
  const covered = products.filter(
    (p) =>
      p.isActive &&
      (values.scope === "all" ||
        (values.scope === "products" && values.productIds.includes(p.id)) ||
        (values.scope === "collections" &&
          p.collectionIds.some((c) => values.collectionIds.includes(c)))),
  );
  const prices = covered.flatMap((p) => p.minPrice ?? []);
  return {
    count: covered.length,
    minPrice: prices.length ? Math.min(...prices) : null,
  };
}

export const OFFER_ACTION_ERRORS = [
  "INVALID_INPUT",
  "OFFER_NOT_FOUND",
  "SLUG_TAKEN",
  "EMPTY_SCOPE",
  "DISCOUNT_TOO_LARGE",
  "SERVER_ERROR",
] as const;
export type OfferActionError = (typeof OFFER_ACTION_ERRORS)[number];

export type OfferActionResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: OfferActionError };
