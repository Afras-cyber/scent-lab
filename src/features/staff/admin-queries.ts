import "server-only";

import { requireAdmin } from "@/lib/auth/guards";
import type { AdminRole } from "@/lib/auth/permissions";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import type { StaffFormValues } from "./schemas";

export type StaffMember = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  /** Set while 5 wrong passwords keep the account locked. */
  lockedUntil: string | null;
  lastLoginAt: string | null;
  passwordChangedAt: string;
  createdAt: string;
};

const COLUMNS =
  "id, name, email, role, is_active, locked_until, last_login_at, password_changed_at, created_at";

type Row = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  is_active: boolean;
  locked_until: string | null;
  last_login_at: string | null;
  password_changed_at: string;
  created_at: string;
};

function toMember(r: Row): StaffMember {
  const locked = r.locked_until && new Date(r.locked_until) > new Date();
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role,
    isActive: r.is_active,
    lockedUntil: locked ? r.locked_until : null,
    lastLoginAt: r.last_login_at,
    passwordChangedAt: r.password_changed_at,
    createdAt: r.created_at,
  };
}

/** Every account: active ones first, admins before staff, then by name. */
export async function listStaff(): Promise<StaffMember[]> {
  await requireAdmin("staff");
  const { data, error } = await createSupabaseAdminClient()
    .from("admin_users")
    .select(COLUMNS)
    .order("is_active", { ascending: false })
    .order("role")
    .order("name");
  if (error) throw new Error(`Staff lookup failed: ${error.code}`);
  return data.map(toMember);
}

export type AdminStaffMember = StaffMember & { values: StaffFormValues };

export async function getStaffMember(
  id: string,
): Promise<AdminStaffMember | null> {
  await requireAdmin("staff");
  const { data, error } = await createSupabaseAdminClient()
    .from("admin_users")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Staff lookup failed: ${error.code}`);
  if (!data) return null;
  const member = toMember(data);
  return {
    ...member,
    values: {
      name: member.name,
      email: member.email,
      role: member.role,
      isActive: member.isActive,
    },
  };
}
