import { z } from "zod";

import type { Database } from "@/types/database.types";

export type ReviewStatus = Database["public"]["Enums"]["review_status"];
export const REVIEW_STATUSES = [
  "pending",
  "approved",
  "rejected",
] as const satisfies readonly ReviewStatus[];

// One schema for the review form on Track Order and the server action.
// `submit_review` re-checks the same limits in Postgres.
export const reviewFormSchema = z.object({
  rating: z
    .number({ error: "Choose a star rating" })
    .int()
    .min(1, "Choose a star rating")
    .max(5),
  title: z.string().trim().max(120, "Use at most 120 characters"),
  body: z
    .string()
    .trim()
    .min(10, "Tell us a little more (at least 10 characters)")
    .max(2000, "Use at most 2000 characters"),
  name: z
    .string()
    .trim()
    .min(2, "Enter the name to show with your review")
    .max(80, "Use at most 80 characters"),
  location: z.string().trim().max(80, "Use at most 80 characters"),
});

export type ReviewFormValues = z.infer<typeof reviewFormSchema>;

export const submitReviewSchema = reviewFormSchema.extend({
  /** From Track Order: which order and product this review is for. */
  token: z.string().min(1).max(512),
});

export type SubmitReviewInput = z.infer<typeof submitReviewSchema>;

// The review page from a WhatsApp link: one card per product plus an
// optional shop card (`productId: null`), sent together. Cards without stars
// are left out by the form before sending.
export const linkReviewCardSchema = z.object({
  productId: z.uuid().nullable(),
  rating: reviewFormSchema.shape.rating,
  body: reviewFormSchema.shape.body,
});

export type LinkReviewCard = z.infer<typeof linkReviewCardSchema>;

export const submitLinkReviewsSchema = z.object({
  token: z.string().min(1).max(512),
  name: reviewFormSchema.shape.name,
  location: reviewFormSchema.shape.location,
  cards: z.array(linkReviewCardSchema).min(1).max(31),
});

export type SubmitLinkReviewsInput = z.infer<typeof submitLinkReviewsSchema>;

/** "Rate at least one": on `cards`, the form shows its own copy for it. */
export const NEED_ONE_RATING = "NEED_ONE_RATING";

// The review page's form: every card is listed, rating 0 means skipped. A
// rated card needs its text; text without stars asks for the stars.
export const linkReviewFormSchema = z
  .object({
    name: reviewFormSchema.shape.name,
    location: reviewFormSchema.shape.location,
    cards: z.array(
      z.object({
        productId: z.uuid().nullable(),
        rating: z.number().int().min(0).max(5),
        body: z.string(),
      }),
    ),
  })
  .superRefine((values, ctx) => {
    if (!values.cards.some((c) => c.rating > 0)) {
      ctx.addIssue({
        code: "custom",
        path: ["cards"],
        message: NEED_ONE_RATING,
      });
    }
    values.cards.forEach((card, i) => {
      if (card.rating > 0) {
        const body = reviewFormSchema.shape.body.safeParse(card.body);
        if (!body.success) {
          ctx.addIssue({
            code: "custom",
            path: ["cards", i, "body"],
            message: body.error.issues[0]?.message ?? "",
          });
        }
      } else if (card.body.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["cards", i, "rating"],
          message: "Choose a star rating",
        });
      }
    });
  });

export type LinkReviewFormValues = z.infer<typeof linkReviewFormSchema>;

export const SUBMIT_REVIEW_ERRORS = [
  "INVALID_INPUT",
  "LINK_EXPIRED",
  "NOT_REVIEWABLE",
  "ALREADY_REVIEWED",
  "RATE_LIMITED",
  "SERVER_ERROR",
] as const;
export type SubmitReviewError = (typeof SUBMIT_REVIEW_ERRORS)[number];

export type SubmitReviewResult =
  { ok: true } | { ok: false; error: SubmitReviewError };

/** Card key: the product id, or "shop" for the service card. */
export const shopCardKey = "shop";

export type SubmitLinkReviewsResult =
  | {
      ok: true;
      /** Per card key: sent, or already reviewed (counts as done). */
      done: string[];
      /** Cards refused for another reason, by key. */
      failed: Record<string, SubmitReviewError>;
    }
  | { ok: false; error: SubmitReviewError };

// Admin moderation.

export const reviewListParamsSchema = z.object({
  status: z.enum(REVIEW_STATUSES).catch("pending"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type ReviewListParams = z.infer<typeof reviewListParamsSchema>;

export function parseReviewListParams(
  raw: Record<string, string | string[] | undefined>,
): ReviewListParams {
  const first = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;
  return reviewListParamsSchema.parse({
    status: first(raw.status),
    page: first(raw.page),
  });
}

export const moderateReviewSchema = z.object({
  id: z.uuid(),
  status: z.enum(["approved", "rejected"]),
});

export type ModerateReviewInput = z.infer<typeof moderateReviewSchema>;

// Reviews staff add from WhatsApp (/admin/reviews/new and /[id]): published
// on save. `productId` "" is a shop review. The written text is required
// even with a voice note (search engines and people who can't play audio).

export const SHOP_REVIEW = "";

export const whatsappReviewFormSchema = z.object({
  productId: z.uuid().or(z.literal(SHOP_REVIEW)),
  customerName: reviewFormSchema.shape.name,
  location: reviewFormSchema.shape.location,
  rating: reviewFormSchema.shape.rating,
  body: reviewFormSchema.shape.body,
  /** The day the message arrived, Sri Lanka date (YYYY-MM-DD). */
  receivedOn: z.iso.date("Pick the day you received it"),
  /** Optional: links the review to its order ("Verified order"). */
  orderCode: z.string().trim().max(20),
  /** Required while a screenshot or voice note is attached. */
  consent: z.boolean(),
});

export type WhatsappReviewFormValues = z.infer<typeof whatsappReviewFormSchema>;

export const saveWhatsappReviewSchema = whatsappReviewFormSchema.extend({
  /** Missing for a new review. */
  id: z.uuid().optional(),
  /** Editing: drop the stored screenshot. */
  removeImage: z.boolean().optional(),
});

export type SaveWhatsappReviewInput = z.infer<typeof saveWhatsappReviewSchema>;

export const WHATSAPP_REVIEW_ERRORS = [
  "INVALID_INPUT",
  "NOT_FOUND",
  "ORDER_NOT_FOUND",
  "ORDER_NOT_DELIVERED",
  "PRODUCT_NOT_IN_ORDER",
  "ALREADY_REVIEWED",
  "CONSENT_REQUIRED",
  "IMAGE_INVALID",
  "SERVER_ERROR",
] as const;
export type WhatsappReviewError = (typeof WHATSAPP_REVIEW_ERRORS)[number];

export type WhatsappReviewResult =
  { ok: true; id: string } | { ok: false; error: WhatsappReviewError };

export type ReviewActionResult =
  | { ok: true }
  | { ok: false; error: "INVALID_INPUT" | "NOT_FOUND" | "SERVER_ERROR" };
