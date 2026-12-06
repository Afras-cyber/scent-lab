import { z } from "zod";

import { checkoutConfig, commerceConfig } from "@/config";
import { normalizeLkPhone } from "@/lib/phone";

// One schema for the checkout form (React Hook Form on the client) and the
// server action. `create_order` re-checks the same limits in Postgres. The
// bank slip is a file, so the server action checks it apart from this schema.

const { maxQtyPerLine, maxLinesPerOrder, paymentMethods } = commerceConfig;

const lkPhone = z
  .string()
  .trim()
  .refine((v) => normalizeLkPhone(v) !== null, {
    message: "Enter a Sri Lankan number, e.g. 077 123 4567",
  });

const emailFormat = z.email();

export const checkoutFields = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(100, "Use at most 100 characters"),
  phone: lkPhone,
  /** Ticked: WhatsApp on the phone number, so `whatsapp` is ignored. */
  whatsappSame: z.boolean(),
  whatsapp: z.string().trim().max(30),
  email: z
    .string()
    .trim()
    .max(254, "Use at most 254 characters")
    .refine((v) => v === "" || emailFormat.safeParse(v).success, {
      message: "Enter a valid email, or leave it empty",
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
  /** Store pickup is shown as "Coming soon" and can't be chosen. */
  deliveryMethod: z.enum(["courier", "flash"]),
  /** Nothing is preselected, so the customer must pick one. */
  paymentMethod: z.enum(paymentMethods, {
    error: checkoutConfig.form.payment.required,
  }),
  acceptTerms: z
    .boolean()
    .refine((v) => v, { message: checkoutConfig.form.terms.required }),
});

// A separate WhatsApp number is required (and must be Sri Lankan) only when
// the box is unticked.
const requireWhatsapp = (
  values: { whatsappSame: boolean; whatsapp: string },
  ctx: z.RefinementCtx,
) => {
  if (!values.whatsappSame && normalizeLkPhone(values.whatsapp) === null) {
    ctx.addIssue({
      code: "custom",
      path: ["whatsapp"],
      message: "Enter your WhatsApp number, e.g. 077 123 4567",
    });
  }
};

// Flash riders are booked by the customer, so nobody would collect the cash.
const noCodWithFlash = (
  values: { paymentMethod: string; deliveryMethod: string },
  ctx: z.RefinementCtx,
) => {
  if (values.paymentMethod === "cod" && values.deliveryMethod === "flash") {
    ctx.addIssue({
      code: "custom",
      path: ["paymentMethod"],
      message: checkoutConfig.codFlashNote,
    });
  }
};

export const checkoutFormSchema = checkoutFields
  .superRefine(requireWhatsapp)
  .superRefine(noCodWithFlash);

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

export const placeOrderSchema = checkoutFields
  .extend({
    /** Generated when the page opens; retries and double clicks reuse it. */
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
  })
  .superRefine(requireWhatsapp)
  .superRefine(noCodWithFlash);

export type PlaceOrderInput = z.input<typeof placeOrderSchema>;

export const PLACE_ORDER_ERRORS = [
  "INVALID_INPUT",
  "VARIANT_UNAVAILABLE",
  "INSUFFICIENT_STOCK",
  "UNKNOWN_DISTRICT",
  "DELIVERY_METHOD_UNAVAILABLE",
  "SLIP_REQUIRED",
  "SLIP_INVALID",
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
