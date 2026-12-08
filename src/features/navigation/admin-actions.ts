"use server";

import { refresh, updateTag } from "next/cache";

import { CATALOG_TAGS } from "@/features/catalog/queries";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  navigationSchema,
  type MenuLink,
  type NavigationActionResult,
  type NavigationValues,
} from "./schemas";

/** Saves the header's nav row, Shop All columns and featured card. */
export async function saveNavigation(
  input: NavigationValues,
): Promise<NavigationActionResult> {
  const admin = await requireAdmin("catalog");
  const parsed = navigationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const v = parsed.data;

  // Keep only the field each link uses.
  const clean = (link: MenuLink): MenuLink =>
    link.kind === "collection"
      ? { ...link, href: "" }
      : { ...link, collectionId: "" };
  const value: NavigationValues = {
    mainNav: v.mainNav.map((item) => ({ ...item, link: clean(item.link) })),
    groups: v.groups.map((g) => ({ ...g, links: g.links.map(clean) })),
    featured: { ...v.featured, link: clean(v.featured.link) },
  };

  const links = [
    ...value.mainNav.map((item) => item.link),
    ...value.groups.flatMap((g) => g.links),
    ...(value.featured.enabled ? [value.featured.link] : []),
  ];
  const ids = [
    ...new Set(
      links.filter((l) => l.kind === "collection").map((l) => l.collectionId),
    ),
  ];

  const supabase = createSupabaseAdminClient();
  if (ids.length > 0) {
    const { count, error } = await supabase
      .from("collections")
      .select("id", { count: "exact", head: true })
      .in("id", ids);
    if (error) {
      console.error("saveNavigation collections failed", error.code);
      return { ok: false, error: "SERVER_ERROR" };
    }
    if (count !== ids.length) return { ok: false, error: "UNKNOWN_COLLECTION" };
  }

  const { error } = await supabase.from("site_settings").upsert({
    key: "navigation",
    value,
    is_public: true,
    updated_by: admin.id,
  });
  if (error) {
    console.error("saveNavigation failed", error.code);
    return { ok: false, error: "SERVER_ERROR" };
  }

  updateTag(CATALOG_TAGS.settings);
  refresh();
  return { ok: true };
}

/** Removes the saved menus, so the header uses the config defaults again. */
export async function resetNavigation(): Promise<NavigationActionResult> {
  await requireAdmin("catalog");
  const { error } = await createSupabaseAdminClient()
    .from("site_settings")
    .delete()
    .eq("key", "navigation");
  if (error) {
    console.error("resetNavigation failed", error.code);
    return { ok: false, error: "SERVER_ERROR" };
  }

  updateTag(CATALOG_TAGS.settings);
  refresh();
  return { ok: true };
}
