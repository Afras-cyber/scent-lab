import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import { burnPasswordCheck, verifyPassword } from "./password";
import type { AdminRole } from "./permissions";

export type SessionAdmin = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
};

/**
 * Checks an admin email and password. Returns null for every failure (unknown
 * email, wrong password, inactive or locked account) so the login page can't
 * reveal which one it was. `record_admin_login` counts failures and locks the
 * account after 5 in a row.
 */
export async function checkAdminCredentials(
  email: string,
  password: string,
): Promise<SessionAdmin | null> {
  const db = createSupabaseAdminClient();
  const { data: admin, error } = await db
    .from("admin_users")
    .select("id, name, email, role, password_hash, is_active, locked_until")
    .eq("email", email)
    .maybeSingle();
  if (error) throw new Error(`Admin lookup failed: ${error.code}`);

  const locked =
    admin?.locked_until != null && new Date(admin.locked_until) > new Date();
  if (!admin || !admin.is_active || locked) {
    await burnPasswordCheck(password);
    return null;
  }

  const ok = await verifyPassword(admin.password_hash, password);
  const { error: recordError } = await db.rpc("record_admin_login", {
    p_admin_id: admin.id,
    p_success: ok,
  });
  if (recordError) throw new Error(`Login record failed: ${recordError.code}`);

  return ok
    ? { id: admin.id, name: admin.name, email: admin.email, role: admin.role }
    : null;
}
