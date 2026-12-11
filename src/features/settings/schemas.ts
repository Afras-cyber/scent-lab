import { z } from "zod";

import { productTypeSchema } from "@/config/schema";

// Admin settings forms (React Hook Form) and their server actions use the
// same schemas. `save_delivery_settings` re-checks the delivery limits.

const rupees = z
  .number({ error: "Enter an amount in rupees" })
  .int("Whole rupees only")
  .min(0, "Can't be negative");

export const deliverySettingsSchema = z
  .object({
    freeEnabled: z.boolean(),
    freeThreshold: rupees.max(10_000_000),
    /** Product types whose lines count towards the threshold. */
    freeTypes: z.array(productTypeSchema).max(10),
    flash: z.object({
      enabled: z.boolean(),
      hours: z.string().trim().max(60, "Use at most 60 characters"),
      pickupArea: z.string().trim().max(80, "Use at most 80 characters"),
    }),
    codHandling: z.object({
      enabled: z.boolean(),
      fee: rupees.max(100_000),
    }),
    zones: z
      .array(
        z.object({
          id: z.uuid(),
          /** Shown only; districts are fixed. */
          district: z.string(),
          fee: rupees.max(100_000),
          estimatedDays: z
            .string()
            .trim()
            .min(1, "Enter the delivery time")
            .max(40, "Use at most 40 characters"),
          isActive: z.boolean(),
          flashAvailable: z.boolean(),
        }),
      )
      .min(1)
      .max(100)
      .refine((zones) => zones.some((z) => z.isActive), {
        message: "Keep at least one district on, or nobody can check out.",
      }),
  })
  .superRefine((v, ctx) => {
    if (v.freeEnabled && v.freeTypes.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["freeTypes"],
        message: "Pick at least one type, or turn free delivery off",
      });
    }
    if (!v.flash.enabled) return;
    if (!v.flash.hours) {
      ctx.addIssue({
        code: "custom",
        path: ["flash", "hours"],
        message: "Enter the pickup hours",
      });
    }
    if (!v.flash.pickupArea) {
      ctx.addIssue({
        code: "custom",
        path: ["flash", "pickupArea"],
        message: "Enter where orders are collected",
      });
    }
  });

export type DeliverySettingsValues = z.infer<typeof deliverySettingsSchema>;

const bankField = z.string().trim().max(80, "Use at most 80 characters");

/** Empty fields fall back to `commerceConfig.bankTransfer`. */
export const bankDetailsSchema = z.object({
  bankName: bankField,
  accountName: bankField,
  accountNumber: bankField.regex(
    /^[0-9 -]*$/,
    "Numbers, spaces and dashes only",
  ),
  branch: bankField,
});

export type BankDetailsValues = z.infer<typeof bankDetailsSchema>;

export const SETTINGS_ACTION_ERRORS = [
  "INVALID_INPUT",
  "ZONE_NOT_FOUND",
  "NO_ACTIVE_ZONE",
  "SERVER_ERROR",
] as const;
export type SettingsActionError = (typeof SETTINGS_ACTION_ERRORS)[number];

export type SettingsActionResult =
  { ok: true } | { ok: false; error: SettingsActionError };
