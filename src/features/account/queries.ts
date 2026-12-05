import "server-only";

import { requireAdmin } from "@/lib/auth/guards";
import type { AdminRole } from "@/lib/auth/permissions";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type OwnAccount = {
  name: string;
  email: string;
  role: AdminRole;
  passwordChangedAt: string;
};

/** The signed-in person's own account, for "My account". */
export async function getOwnAccount(): Promise<OwnAccount> {
  const admin = await requireAdmin();
  const { data, error } = await createSupabaseAdminClient()
    .from("admin_users")
    .select("password_changed_at")
    .eq("id", admin.id)
    .single();
  if (error) throw new Error(`Account lookup failed: ${error.code}`);
  return {
    name: admin.name,
    email: admin.email,
    role: admin.role,
    passwordChangedAt: data.password_changed_at,
  };
}
