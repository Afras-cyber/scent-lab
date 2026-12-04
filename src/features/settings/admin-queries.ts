import "server-only";

import { commerceConfig } from "@/config";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import type { BankDetailsValues, DeliverySettingsValues } from "./schemas";

/** Who last saved a setting, when known. */
export type SettingChange = { at: string; by: string | null } | null;

export type AdminSettings = {
  delivery: DeliverySettingsValues;
  deliveryChange: SettingChange;
  /** Stored overrides only; empty fields use the config values. */
  bank: BankDetailsValues;
  bankChange: SettingChange;
};

const text = (v: unknown) => (typeof v === "string" ? v : "");

/** Every editable setting, all districts included. Live, not cached. */
export async function getAdminSettings(): Promise<AdminSettings> {
  await requireAdmin("settings");
  const db = createSupabaseAdminClient();
  const [zones, settings] = await Promise.all([
    db
      .from("delivery_zones")
      .select(
        "id, district, fee_lkr, estimated_days, is_active, flash_available",
      )
      .order("sort_order")
      .order("district"),
    db
      .from("site_settings")
      .select("key, value, updated_at, admin_users (name)")
      .in("key", [
        "free_delivery_threshold_lkr",
        "free_delivery_enabled",
        "flash_delivery",
        "bank_transfer",
      ]),
  ]);
  if (zones.error || settings.error) {
    throw new Error(
      `Settings lookup failed: ${(zones.error ?? settings.error)?.code}`,
    );
  }

  const row = (key: string) => settings.data.find((s) => s.key === key);
  const change = (key: string): SettingChange => {
    const r = row(key);
    return r ? { at: r.updated_at, by: r.admin_users?.name ?? null } : null;
  };

  const threshold = Number(row("free_delivery_threshold_lkr")?.value);
  const bank = row("bank_transfer")?.value as Record<string, unknown> | null;
  const flash = row("flash_delivery")?.value as Record<string, unknown> | null;

  return {
    delivery: {
      freeEnabled: row("free_delivery_enabled")?.value !== false,
      flash: {
        enabled: flash?.enabled === true,
        hours: text(flash?.hours),
        pickupArea: text(flash?.pickupArea),
      },
      freeThreshold:
        Number.isInteger(threshold) && threshold >= 0
          ? threshold
          : commerceConfig.freeDeliveryThresholdLkr,
      zones: zones.data.map((z) => ({
        id: z.id,
        district: z.district,
        fee: z.fee_lkr,
        estimatedDays: z.estimated_days,
        isActive: z.is_active,
        flashAvailable: z.flash_available,
      })),
    },
    deliveryChange: change("free_delivery_threshold_lkr"),
    bank: {
      bankName: text(bank?.bankName),
      accountName: text(bank?.accountName),
      accountNumber: text(bank?.accountNumber),
      branch: text(bank?.branch),
    },
    bankChange: change("bank_transfer"),
  };
}
