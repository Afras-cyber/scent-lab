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

export type ReviewActionResult =
  | { ok: true }
  | { ok: false; error: "INVALID_INPUT" | "NOT_FOUND" | "SERVER_ERROR" };
