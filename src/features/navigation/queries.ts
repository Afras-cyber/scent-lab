import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { CATALOG_TAGS, listCollections } from "@/features/catalog/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { resolveNavigation, type ResolvedNavigation } from "./resolve";

/**
 * The header's nav row and Shop All menu: the `navigation` setting (edited at
 * /admin/menus) or the config defaults. Tagged with collections too, so
 * hiding or deleting a collection removes its links at once.
 */
export async function getNavigation(): Promise<ResolvedNavigation> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAGS.settings, CATALOG_TAGS.collections);

  const [{ data, error }, collections] = await Promise.all([
    createSupabaseServerClient()
      .from("site_settings")
      .select("value")
      .eq("key", "navigation")
      .maybeSingle(),
    listCollections(),
  ]);
  if (error) throw new Error(`getNavigation: ${error.message}`);
  return resolveNavigation(data?.value ?? null, collections);
}
