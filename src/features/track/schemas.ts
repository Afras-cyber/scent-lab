import { z } from "zod";

import type { DeliveryMethod, PaymentMethod } from "@/config";
import { normalizeOrderCode } from "@/lib/order-code";
import { normalizeLkPhone } from "@/lib/phone";
import type { Database } from "@/types/database.types";

// One schema for the Track Order form and `/api/track` (spec §12).

export const trackFormSchema = z.object({
  code: z
    .string()
    .trim()
    .max(30)
    .refine((v) => normalizeOrderCode(v) !== null, {
      message: "Enter your Order ID, e.g. AYD-10482",
    }),
  phone: z
    .string()
    .trim()
    .max(30)
    .refine((v) => normalizeLkPhone(v) !== null, {
      message: "Enter the phone number you used at checkout",
    }),
});

export type TrackFormValues = z.infer<typeof trackFormSchema>;

export const trackRequestSchema = trackFormSchema.extend({
  /** Cloudflare Turnstile token; required after a failed lookup. */
  turnstileToken: z.string().max(2048).optional(),
});

export type TrackRequest = z.input<typeof trackRequestSchema>;

export type OrderStatus = Database["public"]["Enums"]["order_status"];
export type PaymentStatus = Database["public"]["Enums"]["payment_status"];

/** Statuses after which the order no longer changes, so polling stops. */
export const FINAL_STATUSES: readonly OrderStatus[] = [
  "delivered",
  "cancelled",
  "returned",
];

/**
 * What Track Order may show. No name, address, phone or email: whoever knows
 * the Order ID and phone sees only this (spec §12).
 */
export type TrackedOrder = {
  code: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  deliveryMethod: DeliveryMethod;
  city: string;
  total: number;
  placedAt: string;
  items: { name: string; label: string; quantity: number }[];
  /** Oldest first. */
  events: { status: OrderStatus; at: string }[];
  /**
   * Delivered orders only: one entry per product. `token` signs the right
   * to review it (24 h); null once this order has reviewed it.
   */
  reviews: { product: string; token: string | null }[];
  /** Signed PDF links, valid for `commerceConfig.documentLinkDays`. */
  documents: { invoice: string | null; receipt: string | null };
};

export const TRACK_ERRORS = [
  "INVALID_INPUT",
  "NOT_FOUND",
  "CHALLENGE_REQUIRED",
  "RATE_LIMITED",
  "SERVER_ERROR",
] as const;
export type TrackError = (typeof TRACK_ERRORS)[number];

export type TrackResponse =
  | { ok: true; order: TrackedOrder }
  | {
      ok: false;
      error: TrackError;
      /** The next try needs a Turnstile token. */
      challenge?: boolean;
    };
