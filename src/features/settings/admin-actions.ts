"use server";

import { refresh, updateTag } from "next/cache";

import { CATALOG_TAGS } from "@/features/catalog/queries";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  bankDetailsSchema,
  deliverySettingsSchema,
  SETTINGS_ACTION_ERRORS,
  type BankDetailsValues,
  type DeliverySettingsValues,
  type SettingsActionResult,
} from "./schemas";

/**
 * Saves the free-delivery switch, threshold and counted product types, the
 * Flash delivery settings, the COD handling charges and every district's fee,
 * state and Flash availability.
 */
export async function saveDeliverySettings(
  input: DeliverySettingsValues,
): Promise<SettingsActionResult> {
  const admin = await requireAdmin("settings");
  const parsed = deliverySettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };

  const { error } = await createSupabaseAdminClient().rpc(
    "save_delivery_settings",
    {
      p_free_enabled: parsed.data.freeEnabled,
      p_free_threshold_lkr: parsed.data.freeThreshold,
      p_free_types: parsed.data.freeTypes,
      p_flash: parsed.data.flash,
      p_cod_handling: parsed.data.codHandling,
      p_zones: parsed.data.zones.map((z) => ({
        id: z.id,
        fee_lkr: z.fee,
        estimated_days: z.estimatedDays,
        is_active: z.isActive,
        flash_available: z.flashAvailable,
      })),
      p_admin_id: admin.id,
    },
  );
  if (error) {
    const code =
      SETTINGS_ACTION_ERRORS.find((c) => c === error.message) ?? "SERVER_ERROR";
    if (code === "SERVER_ERROR") {
      console.error("save_delivery_settings failed", error.code);
    }
    return { ok: false, error: code };
  }

  // Cart, checkout and the product page's delivery checker.
  updateTag(CATALOG_TAGS.settings);
  updateTag(CATALOG_TAGS.deliveryZones);
  refresh();
  return { ok: true };
}

/** Saves the bank transfer details shown after a bank transfer order. */
export async function saveBankDetails(
  input: BankDetailsValues,
): Promise<SettingsActionResult> {
  const admin = await requireAdmin("settings");
  const parsed = bankDetailsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };

  const { error } = await createSupabaseAdminClient()
    .from("site_settings")
    .upsert({
      key: "bank_transfer",
      value: parsed.data,
      is_public: true,
      updated_by: admin.id,
    });
  if (error) {
    console.error("saveBankDetails failed", error.code);
    return { ok: false, error: "SERVER_ERROR" };
  }

  updateTag(CATALOG_TAGS.settings);
  refresh();
  return { ok: true };
}
