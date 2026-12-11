import "server-only";

import { commerceConfig } from "@/config";
import { productTypeSchema } from "@/config/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import type { BankDetailsValues, DeliverySettingsValues } from "./schemas";

/** Who last saved a setting, when known. */
export type SettingChange = { at: string; by: string | null } | null;

const text = (v: unknown) => (typeof v === "string" ? v : "");

type SettingRow = {
  key: string;
  value: unknown;
  updated_at: string;
  admin_users: { name: string } | null;
};

export const changeOf = (row: SettingRow | undefined): SettingChange =>
  row ? { at: row.updated_at, by: row.admin_users?.name ?? null } : null;

/** Stored setting rows for `keys`, with who saved them. */
export async function settingRows(keys: string[]): Promise<SettingRow[]> {
  const { data, error } = await createSupabaseAdminClient()
    .from("site_settings")
    .select("key, value, updated_at, admin_users (name)")
    .in("key", keys);
  if (error) throw new Error(`Settings lookup failed: ${error.code}`);
  return data;
}

/**
 * The /admin/delivery form: free delivery, Flash, COD handling charges and
 * every district. Live, not cached.
 */
export async function getAdminDeliverySettings(): Promise<{
  values: DeliverySettingsValues;
  change: SettingChange;
}> {
  await requireAdmin("settings");
  const [zones, rows] = await Promise.all([
    createSupabaseAdminClient()
      .from("delivery_zones")
      .select(
        "id, district, fee_lkr, estimated_days, is_active, flash_available",
      )
      .order("sort_order")
      .order("district"),
    settingRows([
      "free_delivery_threshold_lkr",
      "free_delivery_enabled",
      "free_delivery_types",
      "flash_delivery",
      "cod_handling",
    ]),
  ]);
  if (zones.error) throw new Error(`Zones lookup failed: ${zones.error.code}`);

  const row = (key: string) => rows.find((r) => r.key === key);
  const threshold = Number(row("free_delivery_threshold_lkr")?.value);
  const flash = row("flash_delivery")?.value as Record<string, unknown> | null;
  const handling = row("cod_handling")?.value as Record<string, unknown> | null;
  const handlingFee = Number(handling?.fee);
  const freeTypes = productTypeSchema
    .array()
    .safeParse(row("free_delivery_types")?.value);

  return {
    values: {
      freeEnabled: row("free_delivery_enabled")?.value !== false,
      freeThreshold:
        Number.isInteger(threshold) && threshold >= 0
          ? threshold
          : commerceConfig.freeDeliveryThresholdLkr,
      freeTypes: freeTypes.success
        ? freeTypes.data
        : [...commerceConfig.freeDeliveryTypes],
      flash: {
        enabled: flash?.enabled === true,
        hours: text(flash?.hours),
        pickupArea: text(flash?.pickupArea),
      },
      codHandling: {
        enabled: handling?.enabled === true,
        fee:
          Number.isInteger(handlingFee) && handlingFee >= 0 ? handlingFee : 0,
      },
      zones: zones.data.map((z) => ({
        id: z.id,
        district: z.district,
        fee: z.fee_lkr,
        estimatedDays: z.estimated_days,
        isActive: z.is_active,
        flashAvailable: z.flash_available,
      })),
    },
    // `save_delivery_settings` writes every key; the threshold row carries it.
    change: changeOf(row("free_delivery_threshold_lkr")),
  };
}

/**
 * The bank details form: stored overrides only; empty fields use the config
 * values. Live, not cached.
 */
export async function getAdminBankDetails(): Promise<{
  values: BankDetailsValues;
  change: SettingChange;
}> {
  await requireAdmin("settings");
  const [row] = await settingRows(["bank_transfer"]);
  const bank = row?.value as Record<string, unknown> | null | undefined;
  return {
    values: {
      bankName: text(bank?.bankName),
      accountName: text(bank?.accountName),
      accountNumber: text(bank?.accountNumber),
      branch: text(bank?.branch),
    },
    change: changeOf(row),
  };
}
