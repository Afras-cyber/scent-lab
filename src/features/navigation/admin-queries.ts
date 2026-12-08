import "server-only";

import {
  changeOf,
  settingRows,
  type SettingChange,
} from "@/features/settings/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import { collectionSlugOf, defaultNavigation } from "./resolve";
import {
  navigationSchema,
  type MenuLink,
  type NavigationValues,
} from "./schemas";

/** A collection in the link picker; hidden ones are marked. */
export type MenuCollectionOption = {
  id: string;
  name: string;
  isActive: boolean;
};

/**
 * The /admin/menus form: the saved menus, or the config defaults (with
 * `/collections/<slug>` links turned into collection links) when nothing is
 * saved yet. Live, not cached.
 */
export async function getAdminNavigation(): Promise<{
  values: NavigationValues;
  /** The setup menus, for "Use the setup menus". */
  defaults: NavigationValues;
  saved: boolean;
  change: SettingChange;
  collections: MenuCollectionOption[];
}> {
  await requireAdmin("catalog");
  const [rows, collections] = await Promise.all([
    settingRows(["navigation"]),
    createSupabaseAdminClient()
      .from("collections")
      .select("id, slug, name, is_active")
      .order("sort_order")
      .order("name"),
  ]);
  if (collections.error) {
    throw new Error(`Collection list failed: ${collections.error.code}`);
  }

  const [row] = rows;
  const stored = row ? navigationSchema.safeParse(row.value) : null;
  const defaults = toCollectionLinks(defaultNavigation(), collections.data);

  return {
    values: stored?.success ? stored.data : defaults,
    defaults,
    saved: !!stored?.success,
    change: changeOf(row),
    collections: collections.data.map((c) => ({
      id: c.id,
      name: c.name,
      isActive: c.is_active,
    })),
  };
}

function toCollectionLinks(
  values: NavigationValues,
  collections: { id: string; slug: string; name: string }[],
): NavigationValues {
  const convert = (link: MenuLink): MenuLink => {
    const slug = link.kind === "path" ? collectionSlugOf(link.href) : null;
    const c = slug ? collections.find((x) => x.slug === slug) : undefined;
    if (!c) return link;
    return {
      kind: "collection",
      collectionId: c.id,
      href: "",
      // Keep a label that differs from the name ("Oud Collection").
      label: link.label === c.name ? "" : link.label,
    };
  };
  return {
    mainNav: values.mainNav.map((item) => ({
      ...item,
      link: convert(item.link),
    })),
    groups: values.groups.map((g) => ({ ...g, links: g.links.map(convert) })),
    featured: { ...values.featured, link: convert(values.featured.link) },
  };
}
