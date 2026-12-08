import type { Database } from "@/types/database.types";

export type AdminRole = Database["public"]["Enums"]["admin_role"];

/** Parts of the admin panel, each guarded on its own. */
export type AdminArea =
  "orders" | "reviews" | "catalog" | "customers" | "settings" | "staff";

// Staff handle the daily work; admins can do everything.
const STAFF_AREAS: readonly AdminArea[] = ["orders", "reviews"];

export function canAccess(role: AdminRole, area: AdminArea): boolean {
  return role === "admin" || STAFF_AREAS.includes(area);
}
