import "server-only";

import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import { auth } from "./auth";
import type { SessionAdmin } from "./credentials";
import { canAccess, type AdminArea } from "./permissions";

export const ADMIN_LOGIN_PATH = "/admin/login";

// Once per request: the session, then the account as it is now, so a
// deactivated account, a changed role or a new password takes effect at once.
const loadAdmin = cache(async (): Promise<SessionAdmin | null> => {
  // auth() uses crypto before it reads the cookie; mark this request-time
  // first, or Cache Components tries to prerender it.
  await connection();
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const { data, error } = await createSupabaseAdminClient()
    .from("admin_users")
    .select("id, name, email, role, is_active, password_changed_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Admin lookup failed: ${error.code}`);
  if (!data?.is_active) return null;
  // Signed in before the password last changed (or before sign-in times
  // were recorded): sign in again.
  if (session.user.authAt < new Date(data.password_changed_at).getTime()) {
    return null;
  }
  return { id: data.id, name: data.name, email: data.email, role: data.role };
});

/**
 * The signed-in staff member, or a redirect to the login page. With `area`,
 * roles without access get a 404. Call it in the admin layout, in every admin
 * page and data function, and in every admin server action: the proxy only
 * redirects visitors without a session cookie.
 */
export async function requireAdmin(area?: AdminArea): Promise<SessionAdmin> {
  const admin = await loadAdmin();
  if (!admin) redirect(ADMIN_LOGIN_PATH);
  if (area && !canAccess(admin.role, area)) notFound();
  return admin;
}
