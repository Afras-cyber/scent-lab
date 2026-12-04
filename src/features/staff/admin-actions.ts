"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/guards";
import { hashPassword } from "@/lib/auth/password";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  newStaffSchema,
  passwordFormSchema,
  STAFF_ACTION_ERRORS,
  updateStaffSchema,
  type NewStaffValues,
  type PasswordFormValues,
  type StaffActionError,
  type StaffActionResult,
  type UpdateStaffInput,
} from "./schemas";

const fail = (error: StaffActionError) => ({ ok: false, error }) as const;

/** Maps a database error to a stable code; logs only the unexpected ones. */
function dbError(
  action: string,
  error: { code: string; message: string },
): { ok: false; error: StaffActionError } {
  if (error.code === "23505") return fail("EMAIL_TAKEN");
  const known = STAFF_ACTION_ERRORS.find((c) => c === error.message);
  if (known) return fail(known);
  console.error(`${action} failed`, error.code);
  return fail("SERVER_ERROR");
}

/**
 * A new password, set by the server so it shares a clock with the session
 * sign-in time. It also clears a lockout and signs out the account's
 * sessions (`requireAdmin` compares the two).
 */
async function passwordColumns(password: string) {
  return {
    password_hash: await hashPassword(password),
    password_changed_at: new Date().toISOString(),
    failed_login_count: 0,
    locked_until: null,
  };
}

/** Creates an account. The admin passes the first password on in person. */
export async function createStaff(
  input: NewStaffValues,
): Promise<StaffActionResult<{ id: string }>> {
  await requireAdmin("staff");
  const parsed = newStaffSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT");
  const v = parsed.data;

  const { data, error } = await createSupabaseAdminClient()
    .from("admin_users")
    .insert({
      name: v.name,
      email: v.email,
      role: v.role,
      is_active: v.isActive,
      ...(await passwordColumns(v.password)),
    })
    .select("id")
    .single();
  if (error) return dbError("createStaff", error);
  return { ok: true, id: data.id };
}

/** Name, email, role and active state. Nobody can demote or switch off themselves. */
export async function updateStaff(
  input: UpdateStaffInput,
): Promise<StaffActionResult> {
  const admin = await requireAdmin("staff");
  const parsed = updateStaffSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT");
  const { id, ...v } = parsed.data;
  if (id === admin.id && (v.role !== "admin" || !v.isActive)) {
    return fail("SELF_CHANGE");
  }

  const { data, error } = await createSupabaseAdminClient()
    .from("admin_users")
    .update({
      name: v.name,
      email: v.email,
      role: v.role,
      is_active: v.isActive,
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return dbError("updateStaff", error);
  if (!data) return fail("NOT_FOUND");
  // The shell shows the signed-in name.
  refresh();
  return { ok: true };
}

/**
 * Sets a new password and signs the account out everywhere. `signedOut` is
 * true when it was the caller's own, so the page sends them to sign in.
 */
export async function setStaffPassword(
  id: string,
  input: PasswordFormValues,
): Promise<StaffActionResult<{ signedOut: boolean }>> {
  const admin = await requireAdmin("staff");
  const parsed = passwordFormSchema.safeParse(input);
  if (!parsed.success || !z.uuid().safeParse(id).success) {
    return fail("INVALID_INPUT");
  }

  const { data, error } = await createSupabaseAdminClient()
    .from("admin_users")
    .update(await passwordColumns(parsed.data.password))
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return dbError("setStaffPassword", error);
  if (!data) return fail("NOT_FOUND");
  // Re-rendering now would bounce the caller's own (signed out) request.
  if (id === admin.id) return { ok: true, signedOut: true };
  refresh();
  return { ok: true, signedOut: false };
}

/** Ends a lockout after 5 wrong passwords, keeping the password. */
export async function unlockStaff(id: string): Promise<StaffActionResult> {
  await requireAdmin("staff");
  if (!z.uuid().safeParse(id).success) return fail("INVALID_INPUT");

  const { data, error } = await createSupabaseAdminClient()
    .from("admin_users")
    .update({ failed_login_count: 0, locked_until: null })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return dbError("unlockStaff", error);
  if (!data) return fail("NOT_FOUND");
  refresh();
  return { ok: true };
}
