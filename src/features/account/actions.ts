"use server";

import { requireAdmin } from "@/lib/auth/guards";
import { newPasswordColumns, verifyPassword } from "@/lib/auth/password";
import { rateLimit } from "@/lib/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  changePasswordSchema,
  type AccountActionError,
  type AccountActionResult,
  type ChangePasswordValues,
} from "./schemas";

const fail = (error: AccountActionError) => ({ ok: false, error }) as const;

/**
 * Changes the caller's own password after checking the current one, and signs
 * the account out everywhere (this browser too: the page then refreshes into
 * the login page). Tries are rate limited per account, so a session left open
 * can't be used to guess the password.
 */
export async function changeOwnPassword(
  input: ChangePasswordValues,
): Promise<AccountActionResult> {
  const admin = await requireAdmin();
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT");
  if (!(await rateLimit("passwordChange", admin.id)).ok) {
    return fail("RATE_LIMITED");
  }

  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("admin_users")
    .select("password_hash")
    .eq("id", admin.id)
    .single();
  if (error) {
    console.error("changeOwnPassword lookup failed", error.code);
    return fail("SERVER_ERROR");
  }
  if (!(await verifyPassword(data.password_hash, parsed.data.current))) {
    return fail("WRONG_PASSWORD");
  }

  const { error: updateError } = await db
    .from("admin_users")
    .update(await newPasswordColumns(parsed.data.password))
    .eq("id", admin.id);
  if (updateError) {
    console.error("changeOwnPassword failed", updateError.code);
    return fail("SERVER_ERROR");
  }
  return { ok: true };
}
