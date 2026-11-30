import { z } from "zod";

import { commerceConfig } from "@/config";
import { normalizeLkPhone } from "@/lib/phone";

// One schema for the checkout form (React Hook Form on the client) and the
// server action. `create_order` re-checks the same limits in Postgres.

const { maxQtyPerLine, maxLinesPerOrder, paymentMethods } = commerceConfig;

export const checkoutFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(100, "Use at most 100 characters"),
  phone: z
    .string()
    .trim()
    .refine((v) => normalizeLkPhone(v) !== null, {
      message: "Enter a Sri Lankan number, e.g. 077 123 4567",
    }),
  district: z.string().min(1, "Select your district").max(60),
  city: z
    .string()
    .trim()
    .min(2, "Enter your city or town")
    .max(100, "Use at most 100 characters"),
  address: z
    .string()
    .trim()
    .min(5, "Enter your house number and street")
    .max(300, "Use at most 300 characters"),
  notes: z.string().trim().max(500, "Use at most 500 characters"),
  paymentMethod: z.enum(paymentMethods),
});

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

export const placeOrderSchema = checkoutFormSchema.extend({
  /** Generated when the form opens; retries and double clicks reuse it. */
  idempotencyKey: z.uuid(),
  items: z
    .array(
      z.object({
        variantId: z.uuid(),
        quantity: z.int().min(1).max(maxQtyPerLine),
      }),
    )
    .min(1)
    .max(maxLinesPerOrder),
  /** Honeypot: hidden from people, filled by bots. */
  company: z.string().max(0).optional(),
  /** Cloudflare Turnstile token; single use, checked by the server action. */
  turnstileToken: z.string().max(2048).optional(),
});

export type PlaceOrderInput = z.input<typeof placeOrderSchema>;

export const PLACE_ORDER_ERRORS = [
  "INVALID_INPUT",
  "VARIANT_UNAVAILABLE",
  "INSUFFICIENT_STOCK",
  "UNKNOWN_DISTRICT",
  "RATE_LIMITED",
  "BOT_CHECK_FAILED",
  "SERVER_ERROR",
] as const;
export type PlaceOrderError = (typeof PLACE_ORDER_ERRORS)[number];

export type PlaceOrderResult =
  | { ok: true; code: string }
  | {
      ok: false;
      error: PlaceOrderError;
      /** The cart line the error is about (stock and availability errors). */
      variantId?: string;
    };
