"use server";

import { refresh } from "next/cache";

import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  customerNotesSchema,
  type CustomerActionResult,
  type CustomerNotesInput,
} from "./schemas";

/** Saves the staff notes and tags on a customer. */
export async function saveCustomerNotes(
  customerId: string,
  input: CustomerNotesInput,
): Promise<CustomerActionResult> {
  const admin = await requireAdmin("customers");
  const parsed = customerNotesSchema.safeParse(input);
  if (!parsed.success || typeof customerId !== "string") {
    return { ok: false, error: "INVALID_INPUT" };
  }

  const { data, error } = await createSupabaseAdminClient()
    .from("customers")
    .update({
      notes: parsed.data.notes || null,
      tags: parsed.data.tags,
      notes_updated_at: new Date().toISOString(),
      notes_updated_by: admin.id,
    })
    .eq("id", customerId)
    .select("id");
  if (error) {
    // 22P02: not a uuid.
    if (error.code === "22P02")
      return { ok: false, error: "CUSTOMER_NOT_FOUND" };
    console.error("saveCustomerNotes failed", error.code);
    return { ok: false, error: "SERVER_ERROR" };
  }
  if (data.length === 0) return { ok: false, error: "CUSTOMER_NOT_FOUND" };

  refresh();
  return { ok: true };
}
