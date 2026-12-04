import { z } from "zod";

// One schema for the admin banner form (React Hook Form) and the server
// action. Only `hero` banners are edited here: the home page shows the first
// live one, so the list order is the priority.

/** Sri Lanka keeps one offset all year (no daylight saving). */
const COLOMBO_OFFSET = "+05:30";
const LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** `2026-12-11T09:00` typed in Sri Lanka time → an ISO timestamp. */
export function colomboInputToIso(local: string): string {
  return new Date(`${local}:00${COLOMBO_OFFSET}`).toISOString();
}

const colomboInput = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Colombo",
});

/** An ISO timestamp → the `datetime-local` value in Sri Lanka time. */
export function isoToColomboInput(iso: string): string {
  const parts = Object.fromEntries(
    colomboInput.formatToParts(new Date(iso)).map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

const when = z
  .string()
  .regex(LOCAL, "Pick a date and time")
  .refine((v) => !Number.isNaN(Date.parse(`${v}:00${COLOMBO_OFFSET}`)), {
    message: "Pick a date and time",
  })
  .or(z.literal(""));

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
