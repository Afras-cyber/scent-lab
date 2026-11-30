import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import { commerceConfig } from "@/config";
import { CATALOG_TAGS } from "@/features/catalog/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type BankDetails = {
  bankName: string;
  accountName: string;
  accountNumber: string;
  branch: string;
};

const bankSettingSchema = z
  .object({
    bankName: z.string(),
    accountName: z.string(),
    accountNumber: z.string(),
    branch: z.string(),
  })
  .partial();

/**
 * Bank transfer details: each non-empty field in the `bank_transfer` setting
 * (edited by staff) overrides `commerceConfig.bankTransfer`.
 */
export async function getBankDetails(): Promise<BankDetails> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAGS.settings);

  const { data, error } = await createSupabaseServerClient()
    .from("site_settings")
    .select("value")
    .eq("key", "bank_transfer")
    .maybeSingle();
  if (error) throw new Error(`getBankDetails: ${error.message}`);

  const override = bankSettingSchema.safeParse(data?.value);
  const fields = override.success ? override.data : {};
  const pick = (key: keyof BankDetails) =>
    fields[key]?.trim() || commerceConfig.bankTransfer[key];
  return {
    bankName: pick("bankName"),
    accountName: pick("accountName"),
    accountNumber: pick("accountNumber"),
    branch: pick("branch"),
  };
}
