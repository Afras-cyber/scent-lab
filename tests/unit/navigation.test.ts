import { describe, expect, it } from "vitest";

import { navigationConfig } from "@/config";
import {
  collectionSlugOf,
  defaultNavigation,
  resolveNavigation,
} from "@/features/navigation/resolve";
import {
  navigationSchema,
  type MenuLink,
  type NavigationValues,
} from "@/features/navigation/schemas";

const OUD = "6f1c2b9e-1d7a-4c39-9a7e-2f1b3c4d5e6f";
const GIFTS = "0b6d7c1a-5e2f-4a8b-9c3d-1e2f3a4b5c6d";
const collections = [{ id: OUD, slug: "oud", name: "Oud" }];

const collection = (collectionId: string, label = ""): MenuLink => ({
  kind: "collection",
  collectionId,
  href: "",
  label,
});
const page = (href: string, label: string): MenuLink => ({
  kind: "path",
  collectionId: "",
  href,
  label,
});

const menus = (over: Partial<NavigationValues> = {}): NavigationValues => ({
  mainNav: [
    { link: collection(OUD), badge: "" },
    { link: collection(GIFTS), badge: "" },
    { link: page("/shop?sale=true", "Offers"), badge: "Sale" },
  ],
  groups: [
    {
      title: "By Category",
      links: [collection(OUD, "Oud Collection"), collection(GIFTS)],
      viewAllHref: "/collections",
    },
    { title: "Gifts", links: [collection(GIFTS)], viewAllHref: "" },
  ],
  featured: {
    enabled: true,
    eyebrow: "Featured",
    title: "The Oud Edit",
    text: "Rich, smoky, regal.",
    link: collection(OUD, "Shop now"),
  },
  ...over,
});

describe("resolveNavigation", () => {
  it("uses the config menus when nothing is saved or the row is invalid", () => {
    for (const stored of [null, { mainNav: "nope" }]) {
      const nav = resolveNavigation(stored, collections);
      expect(nav.megaMenu.featured?.title).toBe(
        navigationConfig.megaMenu.featured.title,
      );
      // Typed /collections/<slug> paths to missing collections drop out too.
      expect(nav.mainNav.map((l) => l.href)).not.toContain(
        "/collections/gift-sets",
      );
    }
  });

  it("follows collections by id and leaves out missing ones", () => {
    const nav = resolveNavigation(menus(), collections);
    expect(nav.mainNav).toEqual([
      { label: "Oud", href: "/collections/oud" },
      { label: "Offers", href: "/shop?sale=true", badge: "Sale" },
    ]);
    expect(nav.megaMenu.groups).toEqual([
      {
        title: "By Category",
        links: [{ label: "Oud Collection", href: "/collections/oud" }],
        viewAll: "/collections",
      },
    ]);
    expect(nav.megaMenu.featured?.cta).toEqual({
      label: "Shop now",
      href: "/collections/oud",
    });
  });

  it("hides the featured card when it's off or its collection is gone", () => {
    const off = menus();
    off.featured.enabled = false;
    expect(resolveNavigation(off, collections).megaMenu.featured).toBeNull();
    const gone = menus();
    gone.featured.link = collection(GIFTS, "Shop gifts");
    expect(resolveNavigation(gone, collections).megaMenu.featured).toBeNull();
  });
});

describe("navigationSchema", () => {
  it("accepts the config defaults", () => {
    expect(navigationSchema.safeParse(defaultNavigation()).success).toBe(true);
  });

  it("rejects off-site paths, unlabelled pages and empty columns", () => {
    for (const bad of [
      menus({ mainNav: [{ link: page("//evil.example", "x"), badge: "" }] }),
      menus({ mainNav: [{ link: page("/shop", ""), badge: "" }] }),
      menus({ mainNav: [{ link: collection(""), badge: "" }] }),
      menus({ groups: [{ title: "Empty", links: [], viewAllHref: "" }] }),
    ]) {
      expect(navigationSchema.safeParse(bad).success).toBe(false);
    }
  });

  it("skips the featured card's checks while it's off", () => {
    const v = menus();
    v.featured = {
      ...v.featured,
      enabled: false,
      title: "",
      link: collection(""),
    };
    expect(navigationSchema.safeParse(v).success).toBe(true);
  });
});

describe("collectionSlugOf", () => {
  it("reads collection paths only", () => {
    expect(collectionSlugOf("/collections/oud")).toBe("oud");
    expect(collectionSlugOf("/collections/oud?sort=new")).toBe("oud");
    expect(collectionSlugOf("/collections")).toBeNull();
    expect(collectionSlugOf("/shop?collection=oud")).toBeNull();
  });
});
