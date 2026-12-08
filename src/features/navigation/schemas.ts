import { z } from "zod";

import { SITE_PATH, SITE_PATH_MESSAGE } from "@/lib/site-path";

// The header menus edited at /admin/menus, stored as one `site_settings` row
// (`navigation`). The form (React Hook Form) and `saveNavigation` share this
// schema; the storefront parses the stored value with it too.

export const MENU_LIMITS = { mainNav: 8, groups: 4, links: 10 } as const;

const linkFields = z.object({
  kind: z.enum(["collection", "path"]),
  /** Used when `kind` is "collection": the link follows the collection's URL name. */
  collectionId: z.string(),
  /** Used when `kind` is "path". */
  href: z.string().trim().max(300),
  /** Empty on a collection link: the collection's name is shown. */
  label: z.string().trim().max(40, "Use at most 40 characters"),
});

export type MenuLink = z.infer<typeof linkFields>;

function checkLink(
  link: MenuLink,
  ctx: z.RefinementCtx,
  path: PropertyKey[] = [],
) {
  if (link.kind === "collection") {
    if (!z.uuid().safeParse(link.collectionId).success) {
      ctx.addIssue({
        code: "custom",
        path: [...path, "collectionId"],
        message: "Choose a collection",
      });
    }
    return;
  }
  if (!SITE_PATH.test(link.href)) {
    ctx.addIssue({
      code: "custom",
      path: [...path, "href"],
      message: SITE_PATH_MESSAGE,
    });
  }
  if (!link.label) {
    ctx.addIssue({
      code: "custom",
      path: [...path, "label"],
      message: "Enter a label",
    });
  }
}

const menuLinkSchema = linkFields.superRefine((link, ctx) =>
  checkLink(link, ctx),
);

const text = (max: number) =>
  z.string().trim().max(max, `Use at most ${max} characters`);

export const navigationSchema = z.object({
  mainNav: z
    .array(z.object({ link: menuLinkSchema, badge: text(12) }))
    .max(MENU_LIMITS.mainNav),
  groups: z
    .array(
      z.object({
        title: text(30).min(1, "Enter a title"),
        links: z
          .array(menuLinkSchema)
          .min(1, "Add at least one link")
          .max(MENU_LIMITS.links),
        /** "View all" under the column; empty for none. */
        viewAllHref: text(300)
          .regex(SITE_PATH, SITE_PATH_MESSAGE)
          .or(z.literal("")),
      }),
    )
    .max(MENU_LIMITS.groups),
  featured: z
    .object({
      enabled: z.boolean(),
      eyebrow: text(30),
      title: text(40),
      text: text(80),
      /** The button; its label is the button text. */
      link: linkFields,
    })
    .superRefine((f, ctx) => {
      if (!f.enabled) return;
      for (const key of ["eyebrow", "title", "text"] as const) {
        if (!f[key]) {
          ctx.addIssue({ code: "custom", path: [key], message: "Required" });
        }
      }
      checkLink(f.link, ctx, ["link"]);
    }),
});

export type NavigationValues = z.infer<typeof navigationSchema>;

export const NAVIGATION_ACTION_ERRORS = [
  "INVALID_INPUT",
  "UNKNOWN_COLLECTION",
  "SERVER_ERROR",
] as const;
export type NavigationActionError = (typeof NAVIGATION_ACTION_ERRORS)[number];

export type NavigationActionResult =
  { ok: true } | { ok: false; error: NavigationActionError };
