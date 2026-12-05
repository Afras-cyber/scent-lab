import "server-only";

import { requireAdmin } from "@/lib/auth/guards";
import { isoToColomboInput } from "@/lib/colombo-time";
import { resolveImagePath } from "@/lib/images";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  bannerStatus,
  type BannerFormValues,
  type BannerStatus,
} from "./schemas";

export type AdminBannerRow = {
  id: string;
  title: string;
  image: string;
  status: BannerStatus;
  /** The banner the home page shows right now. */
  showing: boolean;
  startsAt: string | null;
  endsAt: string | null;
};

/** Hero banners in priority order, with their status now. Live, not cached. */
export async function listAdminBanners(): Promise<AdminBannerRow[]> {
  await requireAdmin("catalog");
  const { data, error } = await createSupabaseAdminClient()
    .from("banners")
    .select("id, title, image_desktop_path, is_active, starts_at, ends_at")
    .eq("placement", "hero")
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`Banner list failed: ${error.code}`);

  const now = new Date();
  let showing = false;
  return data.map((b) => {
    const status = bannerStatus(
      { isActive: b.is_active, startsAt: b.starts_at, endsAt: b.ends_at },
      now,
    );
    const first = status === "live" && !showing;
    if (first) showing = true;
    return {
      id: b.id,
      title: b.title,
      image: resolveImagePath(b.image_desktop_path, "banners"),
      status,
      showing: first,
      startsAt: b.starts_at,
      endsAt: b.ends_at,
    };
  });
}

export type AdminBanner = {
  id: string;
  values: BannerFormValues;
  imageDesktop: string;
  imageMobile: string | null;
};

/** The banner as form values, with its artwork. */
export async function getAdminBanner(id: string): Promise<AdminBanner | null> {
  await requireAdmin("catalog");
  const { data, error } = await createSupabaseAdminClient()
    .from("banners")
    .select(
      "id, title, alt, cta_href, is_active, starts_at, ends_at, image_desktop_path, image_mobile_path",
    )
    .eq("id", id)
    .eq("placement", "hero")
    .maybeSingle();
  if (error) throw new Error(`Banner lookup failed: ${error.code}`);
  if (!data) return null;

  return {
    id: data.id,
    values: {
      title: data.title,
      alt: data.alt,
      ctaHref: data.cta_href ?? "",
      isActive: data.is_active,
      startsAt: data.starts_at ? isoToColomboInput(data.starts_at) : "",
      endsAt: data.ends_at ? isoToColomboInput(data.ends_at) : "",
    },
    imageDesktop: resolveImagePath(data.image_desktop_path, "banners"),
    imageMobile: data.image_mobile_path
      ? resolveImagePath(data.image_mobile_path, "banners")
      : null,
  };
}
