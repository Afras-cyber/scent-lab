"use server";

import { refresh, updateTag } from "next/cache";

import { CATALOG_TAGS } from "@/features/catalog/queries";
import { requireAdmin } from "@/lib/auth/guards";
import { colomboInputToIso } from "@/lib/colombo-time";
import { toWebp } from "@/lib/image-processing";
import { isUploadableImage } from "@/lib/image-types";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  saveBannerSchema,
  type BannerActionError,
  type BannerActionResult,
} from "./schemas";

const BUCKET = "banners";

// Artwork is fit inside a square of this size: 2× the design's 1440×548
// desktop banner, 3× its 390×172 mobile one.
const SIZES = { desktop: 2880, mobile: 1200 } as const;

function serverError(
  action: string,
  error: { code?: string; name?: string },
): { ok: false; error: BannerActionError } {
  console.error(`${action} failed`, error.code ?? error.name);
  return { ok: false, error: "SERVER_ERROR" };
}

/** Uploaded artwork is removed; files in public/ (the defaults) are shared. */
async function removeStoredImages(...paths: (string | null | undefined)[]) {
  const stored = paths.filter((p): p is string => !!p && !p.startsWith("/"));
  if (!stored.length) return;
  const { error } = await createSupabaseAdminClient()
    .storage.from(BUCKET)
    .remove(stored);
  // Leftover files only cost storage.
  if (error) console.error("Image cleanup failed", error.name);
}

/** Converts and stores one piece of artwork as `<bannerId>/<uuid>.webp`. */
async function storeImage(
  bannerId: string,
  file: File,
  slot: keyof typeof SIZES,
): Promise<
  { ok: true; path: string } | { ok: false; error: BannerActionError }
> {
  const image = await toWebp(file, SIZES[slot]);
  if (!image) return { ok: false, error: "IMAGE_INVALID" };
  const path = `${bannerId}/${crypto.randomUUID()}.webp`;
  const { error } = await createSupabaseAdminClient()
    .storage.from(BUCKET)
    .upload(path, image.data, { contentType: "image/webp", upsert: false });
  if (error) return serverError("Banner upload", error);
  return { ok: true, path };
}

/**
 * Creates or updates a hero banner. Takes `data` (the form values as JSON)
 * and `desktop` (the desktop artwork: required for a new banner, optional
 * when editing). The mobile artwork has its own action: two 5 MB files
 * would pass the server action body limit.
 */
export async function saveBanner(
  formData: FormData,
): Promise<BannerActionResult<{ id: string }>> {
  await requireAdmin("catalog");
  let json: unknown;
  try {
    json = JSON.parse(String(formData.get("data")));
  } catch {
    return { ok: false, error: "INVALID_INPUT" };
  }
  const parsed = saveBannerSchema.safeParse(json);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const { id: existingId, ...v } = parsed.data;

  const desktop = formData.get("desktop");
  const hasDesktop = desktop instanceof File && desktop.size > 0;
  if (hasDesktop && !isUploadableImage(desktop)) {
    return { ok: false, error: "IMAGE_INVALID" };
  }
  if (!existingId && !hasDesktop) return { ok: false, error: "IMAGE_REQUIRED" };

  const db = createSupabaseAdminClient();
  let old: { image_desktop_path: string } | null = null;
  if (existingId) {
    const { data } = await db
      .from("banners")
      .select("image_desktop_path")
      .eq("id", existingId)
      .eq("placement", "hero")
      .maybeSingle();
    if (!data) return { ok: false, error: "BANNER_NOT_FOUND" };
    old = data;
  }

  const id = existingId ?? crypto.randomUUID();
  let desktopPath: string | undefined;
  if (hasDesktop) {
    const stored = await storeImage(id, desktop, "desktop");
    if (!stored.ok) return stored;
    desktopPath = stored.path;
  }

  const row = {
    title: v.title,
    alt: v.alt,
    cta_href: v.ctaHref || null,
    is_active: v.isActive,
    starts_at: v.startsAt ? colomboInputToIso(v.startsAt) : null,
    ends_at: v.endsAt ? colomboInputToIso(v.endsAt) : null,
    ...(desktopPath && { image_desktop_path: desktopPath }),
  };

  let error;
  if (existingId) {
    ({ error } = await db.from("banners").update(row).eq("id", id));
  } else {
    // New banners go last; move one up to give it priority.
    const { data: last } = await db
      .from("banners")
      .select("sort_order")
      .eq("placement", "hero")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    ({ error } = await db.from("banners").insert({
      ...row,
      id,
      placement: "hero",
      image_desktop_path: desktopPath!,
      sort_order: (last?.sort_order ?? 0) + 1,
    }));
  }
  if (error) {
    await removeStoredImages(desktopPath);
    return serverError("saveBanner", error);
  }
  if (desktopPath) await removeStoredImages(old?.image_desktop_path);

  updateTag(CATALOG_TAGS.banners);
  refresh();
  return { ok: true, id };
}

/** Sets the mobile artwork, replacing any earlier upload. */
export async function uploadBannerMobileImage(
  formData: FormData,
): Promise<BannerActionResult> {
  await requireAdmin("catalog");
  const bannerId = formData.get("bannerId");
  const file = formData.get("file");
  if (typeof bannerId !== "string" || !isUploadableImage(file)) {
    return { ok: false, error: "IMAGE_INVALID" };
  }
  const db = createSupabaseAdminClient();
  const { data: banner } = await db
    .from("banners")
    .select("image_mobile_path")
    .eq("id", bannerId)
    .maybeSingle();
  if (!banner) return { ok: false, error: "BANNER_NOT_FOUND" };

  const stored = await storeImage(bannerId, file, "mobile");
  if (!stored.ok) return stored;
  const { error } = await db
    .from("banners")
    .update({ image_mobile_path: stored.path })
    .eq("id", bannerId);
  if (error) {
    await removeStoredImages(stored.path);
    return serverError("uploadBannerMobileImage", error);
  }
  await removeStoredImages(banner.image_mobile_path);

  updateTag(CATALOG_TAGS.banners);
  refresh();
  return { ok: true };
}

/** Clears the mobile artwork; phones then get the desktop one. */
export async function removeBannerMobileImage(
  bannerId: string,
): Promise<BannerActionResult> {
  await requireAdmin("catalog");
  const db = createSupabaseAdminClient();
  const { data: banner } = await db
    .from("banners")
    .select("image_mobile_path")
    .eq("id", bannerId)
    .maybeSingle();
  if (!banner) return { ok: false, error: "BANNER_NOT_FOUND" };
  const { error } = await db
    .from("banners")
    .update({ image_mobile_path: null })
    .eq("id", bannerId);
  if (error) return serverError("removeBannerMobileImage", error);
  await removeStoredImages(banner.image_mobile_path);

  updateTag(CATALOG_TAGS.banners);
  refresh();
  return { ok: true };
}

/** Moves a banner one place up or down in priority. */
export async function moveBanner(
  id: string,
  direction: -1 | 1,
): Promise<BannerActionResult> {
  await requireAdmin("catalog");
  if (direction !== -1 && direction !== 1) {
    return { ok: false, error: "INVALID_INPUT" };
  }
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("banners")
    .select("id")
    .eq("placement", "hero")
    .order("sort_order")
    .order("created_at");
  if (error) return serverError("moveBanner", error);

  const ids = data.map((b) => b.id);
  const from = ids.indexOf(id);
  if (from === -1) return { ok: false, error: "BANNER_NOT_FOUND" };
  const to = from + direction;
  if (to < 0 || to >= ids.length) return { ok: true };
  [ids[from], ids[to]] = [ids[to]!, ids[from]!];

  const results = await Promise.all(
    ids.map((bid, i) =>
      db
        .from("banners")
        .update({ sort_order: i + 1 })
        .eq("id", bid),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) return serverError("moveBanner", failed.error);

  updateTag(CATALOG_TAGS.banners);
  refresh();
  return { ok: true };
}

export async function deleteBanner(id: string): Promise<BannerActionResult> {
  await requireAdmin("catalog");
  const { data, error } = await createSupabaseAdminClient()
    .from("banners")
    .delete()
    .eq("id", id)
    .select("image_desktop_path, image_mobile_path")
    .maybeSingle();
  if (error) return serverError("deleteBanner", error);
  if (!data) return { ok: false, error: "BANNER_NOT_FOUND" };
  await removeStoredImages(data.image_desktop_path, data.image_mobile_path);
  updateTag(CATALOG_TAGS.banners);
  return { ok: true };
}
