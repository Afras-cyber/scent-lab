import { z } from "zod";

// Admin settings forms (React Hook Form) and their server actions use the
// same schemas. `save_delivery_settings` re-checks the delivery limits.

const rupees = z
  .number({ error: "Enter an amount in rupees" })
  .int("Whole rupees only")
  .min(0, "Can't be negative");

export const deliverySettingsSchema = z.object({
  freeThreshold: rupees.max(10_000_000),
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
      }),
    )
    .min(1)
    .max(100)
    .refine((zones) => zones.some((z) => z.isActive), {
      message: "Keep at least one district on, or nobody can check out.",
    }),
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
