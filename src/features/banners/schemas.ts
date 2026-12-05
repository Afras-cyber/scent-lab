import { z } from "zod";

import { colomboDateTime } from "@/lib/colombo-time";

// One schema for the admin banner form (React Hook Form) and the server
// action. Only `hero` banners are edited here: the home page shows the first
// live one, so the list order is the priority.

const when = colomboDateTime.or(z.literal(""));

export const bannerFormSchema = z
  .object({
    title: z.string().trim().min(2, "Enter a name for this banner").max(120),
    alt: z
      .string()
      .trim()
      .min(3, "Describe the image for screen readers")
      .max(200),
    // Same-site paths only: `//evil.example` would leave the shop.
    ctaHref: z
      .string()
      .trim()
      .max(300)
      .regex(/^\/(?!\/)\S*$/, "Use a shop path that starts with /, e.g. /shop")
      .or(z.literal("")),
    isActive: z.boolean(),
    startsAt: when,
    endsAt: when,
  })
  .refine((v) => !v.startsAt || !v.endsAt || v.endsAt > v.startsAt, {
    path: ["endsAt"],
    message: "Must be after the start",
  });

export type BannerFormValues = z.infer<typeof bannerFormSchema>;

export const EMPTY_BANNER: BannerFormValues = {
  title: "",
  alt: "",
  ctaHref: "",
  isActive: true,
  startsAt: "",
  endsAt: "",
};

export const saveBannerSchema = bannerFormSchema.and(
  z.object({
    /** Missing for a new banner. */
    id: z.uuid().optional(),
  }),
);

export type SaveBannerInput = z.infer<typeof saveBannerSchema>;

export type BannerStatus = "live" | "scheduled" | "ended" | "off";

/** Mirrors the "Live banners are public" RLS policy. */
export function bannerStatus(
  banner: { isActive: boolean; startsAt: string | null; endsAt: string | null },
  now: Date,
): BannerStatus {
  if (!banner.isActive) return "off";
  if (banner.endsAt && new Date(banner.endsAt) <= now) return "ended";
  if (banner.startsAt && new Date(banner.startsAt) > now) return "scheduled";
  return "live";
}

export const BANNER_ACTION_ERRORS = [
  "INVALID_INPUT",
  "BANNER_NOT_FOUND",
  "IMAGE_REQUIRED",
  "IMAGE_INVALID",
  "SERVER_ERROR",
] as const;
export type BannerActionError = (typeof BANNER_ACTION_ERRORS)[number];

export type BannerActionResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: BannerActionError };
