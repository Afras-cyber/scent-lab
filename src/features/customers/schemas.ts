import { z } from "zod";

// /admin/customers: the list's URL params, and the notes and tags form
// (React Hook Form) with its server action.

export const CUSTOMER_SORTS = ["spend", "orders", "recent", "name"] as const;
export type CustomerSort = (typeof CUSTOMER_SORTS)[number];

export const customerListParamsSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  sort: z.enum(CUSTOMER_SORTS).catch("spend"),
  tag: z.string().trim().toLowerCase().max(24).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type CustomerListParams = z.infer<typeof customerListParamsSchema>;

/** First value of each search param, as the page receives them. */
export function parseCustomerListParams(
  raw: Record<string, string | string[] | undefined>,
): CustomerListParams {
  const first = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;
  return customerListParamsSchema.parse({
    q: first(raw.q) || undefined,
    sort: first(raw.sort),
    tag: first(raw.tag) || undefined,
    page: first(raw.page),
  });
}

export const MAX_CUSTOMER_TAGS = 10;

/** Tags are stored lowercase, 1–24 characters (checked in SQL too). */
export function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/\s+/g, " ");
}

export const customerNotesSchema = z.object({
  notes: z.string().trim().max(1000, "Use at most 1000 characters"),
  tags: z
    .array(
      z
        .string()
        .transform(normalizeTag)
        .pipe(z.string().min(1).max(24, "Use at most 24 characters a tag")),
    )
    .max(MAX_CUSTOMER_TAGS, `Use at most ${MAX_CUSTOMER_TAGS} tags`)
    .transform((tags) => [...new Set(tags)]),
});

export type CustomerNotesInput = z.input<typeof customerNotesSchema>;
export type CustomerNotesValues = z.output<typeof customerNotesSchema>;

export const CUSTOMER_ACTION_ERRORS = [
  "INVALID_INPUT",
  "CUSTOMER_NOT_FOUND",
  "SERVER_ERROR",
] as const;
export type CustomerActionError = (typeof CUSTOMER_ACTION_ERRORS)[number];

export type CustomerActionResult =
  { ok: true } | { ok: false; error: CustomerActionError };
