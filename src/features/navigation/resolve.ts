import { navigationConfig } from "@/config";

import {
  navigationSchema,
  type MenuLink,
  type NavigationValues,
} from "./schemas";

// Turns the stored menus into the links the header renders. Pure, so it can
// be unit tested; `getNavigation` feeds it the stored row and the active
// collections.

export type NavLink = { label: string; href: string };
export type MainNavItem = NavLink & { badge?: string };
export type MenuGroup = { title: string; links: NavLink[]; viewAll?: string };
export type FeaturedCard = {
  eyebrow: string;
  title: string;
  text: string;
  cta: NavLink;
};
export type ResolvedNavigation = {
  mainNav: MainNavItem[];
  megaMenu: { groups: MenuGroup[]; featured: FeaturedCard | null };
};

/** An active collection, as `listCollections` returns it. */
type MenuCollection = { id: string; slug: string; name: string };

const pathLink = (label: string, href: string): MenuLink => ({
  kind: "path",
  collectionId: "",
  href,
  label,
});

/** The menus in `navigationConfig`, used until staff save their own. */
export function defaultNavigation(): NavigationValues {
  const { mainNav, megaMenu } = navigationConfig;
  const { featured } = megaMenu;
  return {
    mainNav: mainNav.map((item) => ({
      link: pathLink(item.label, item.href),
      badge: "badge" in item ? item.badge : "",
    })),
    groups: megaMenu.groups.map((group) => ({
      title: group.title,
      links: group.links.map((l) => pathLink(l.label, l.href)),
      viewAllHref: "viewAll" in group ? group.viewAll : "",
    })),
    featured: {
      enabled: true,
      eyebrow: featured.eyebrow,
      title: featured.title,
      text: featured.text,
      link: pathLink(featured.cta.label, featured.cta.href),
    },
  };
}

/** `/collections/<slug>` paths, so typed links to a hidden collection drop out too. */
const COLLECTION_PATH = /^\/collections\/([^/?#]+)\/?(?:[?#].*)?$/;

export function collectionSlugOf(href: string): string | null {
  return COLLECTION_PATH.exec(href)?.[1] ?? null;
}

/**
 * The header menus: the stored value when it's valid, else the config
 * defaults. Links to missing or hidden collections are left out, then any
 * column left empty, and the featured card when it's off or its link is gone.
 */
export function resolveNavigation(
  stored: unknown,
  collections: readonly MenuCollection[],
): ResolvedNavigation {
  const parsed = stored == null ? null : navigationSchema.safeParse(stored);
  const values = parsed?.success ? parsed.data : defaultNavigation();

  const byId = new Map(collections.map((c) => [c.id, c]));
  const slugs = new Set(collections.map((c) => c.slug));
  const livePath = (href: string) => {
    const slug = collectionSlugOf(href);
    return slug === null || slugs.has(slug);
  };

  const resolve = (link: MenuLink): NavLink | null => {
    if (link.kind === "collection") {
      const c = byId.get(link.collectionId);
      return c
        ? { label: link.label || c.name, href: `/collections/${c.slug}` }
        : null;
    }
    return livePath(link.href) ? { label: link.label, href: link.href } : null;
  };

  const mainNav = values.mainNav.flatMap(({ link, badge }) => {
    const resolved = resolve(link);
    if (!resolved) return [];
    return [badge ? { ...resolved, badge } : resolved];
  });

  const groups = values.groups.flatMap((group) => {
    const links = group.links.flatMap((l) => resolve(l) ?? []);
    if (links.length === 0) return [];
    const viewAll =
      group.viewAllHref && livePath(group.viewAllHref)
        ? group.viewAllHref
        : undefined;
    return [{ title: group.title, links, ...(viewAll && { viewAll }) }];
  });

  const { featured: f } = values;
  const cta = f.enabled ? resolve(f.link) : null;
  const featured = cta
    ? { eyebrow: f.eyebrow, title: f.title, text: f.text, cta }
    : null;

  return { mainNav, megaMenu: { groups, featured } };
}
