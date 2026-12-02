"use server";

import { refresh, updateTag } from "next/cache";
import sharp, { type OutputInfo } from "sharp";

import { CATALOG_TAGS } from "@/features/catalog/queries";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_IMAGES,
  PRODUCT_ACTION_ERRORS,
  saveProductSchema,
  slugify,
  type ProductActionError,
  type ProductActionResult,
  type SaveProductInput,
} from "./schemas";

const BUCKET = "products";

// Admin edits must show on the shop at once: expire the catalog caches (and
// each product page, under its old and new slug) for the next request.
function expireCatalog(...slugs: (string | null | undefined)[]) {
  updateTag(CATALOG_TAGS.products);
  updateTag(CATALOG_TAGS.collections);
  for (const slug of new Set(slugs)) if (slug) updateTag(`product:${slug}`);
}

function toError(
  action: string,
  error: { code: string; message: string },
): { ok: false; error: ProductActionError } {
  const code: ProductActionError =
    PRODUCT_ACTION_ERRORS.find((c) => c === error.message) ?? "SERVER_ERROR";
  if (code === "SERVER_ERROR") console.error(`${action} failed`, error.code);
  return { ok: false, error: code };
}

/** Creates or updates a product with its sizes, collections and notes. */
export async function saveProduct(
  input: SaveProductInput,
): Promise<ProductActionResult<{ id: string }>> {
  await requireAdmin("catalog");
  const parsed = saveProductSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const v = parsed.data;

  const { data, error } = await createSupabaseAdminClient().rpc(
    "save_product",
    {
      // null creates a product; the generated types don't model nullable args.
      p_product_id: v.id ?? (null as unknown as string),
      p_product: {
        slug: v.slug,
        name: v.name,
        short_description: v.shortDescription,
        description: v.description,
        gender: v.gender,
        occasions: v.occasions,
        concentration: v.concentration,
        longevity: v.longevity,
        projection: v.projection,
        sweetness: v.sweetness,
        freshness: v.freshness,
        seasons: v.seasons,
        scent_story: v.scentStory,
        is_active: v.isActive,
        is_featured: v.isFeatured,
      },
      p_variants: v.variants.map((variant) => ({
        id: variant.id,
        label: variant.label,
        sku: variant.sku,
        price_lkr: variant.price,
        compare_at_lkr: variant.compareAt,
        stock: variant.stock,
        stock_seen: variant.stockSeen,
        is_active: variant.isActive,
      })),
      p_collection_ids: v.collectionIds,
      p_notes: v.notes.map((n) => ({ note_id: n.noteId, tier: n.tier })),
    },
  );
  if (error) return toError("save_product", error);

  const saved = data as {
    product_id: string;
    slug: string;
    old_slug: string | null;
  };
  expireCatalog(saved.slug, saved.old_slug);
  refresh();
  return { ok: true, id: saved.product_id };
}

/** Deletes a product nobody ordered or reviewed, with its uploaded images. */
export async function deleteProduct(id: string): Promise<ProductActionResult> {
  await requireAdmin("catalog");
  const db = createSupabaseAdminClient();
  const { data, error } = await db.rpc("delete_product", { p_product_id: id });
  if (error) return toError("delete_product", error);

  const deleted = data as { slug: string; image_paths: string[] };
  if (deleted.image_paths.length) {
    const { error: storageError } = await db.storage
      .from(BUCKET)
      .remove(deleted.image_paths);
    // The product is gone either way; leftover files only cost storage.
    if (storageError) console.error("Image cleanup failed", storageError.name);
  }
  expireCatalog(deleted.slug);
  return { ok: true };
}

/** Adds a scent note to pick from (or returns the existing one). */
export async function createNote(
  name: string,
): Promise<ProductActionResult<{ note: { id: string; name: string } }>> {
  await requireAdmin("catalog");
  const clean = name.trim().replace(/\s+/g, " ");
  const slug = slugify(clean);
  if (clean.length < 2 || clean.length > 40 || !slug) {
    return { ok: false, error: "INVALID_INPUT" };
  }
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("notes")
    .upsert(
      { slug, name: clean },
      { onConflict: "slug", ignoreDuplicates: true },
    )
    .select("id, name")
    .maybeSingle();
  if (error) return toError("createNote", error);
  if (data) return { ok: true, note: data };
  // Already there: ignoreDuplicates returns nothing.
  const existing = await db
    .from("notes")
    .select("id, name")
    .eq("slug", slug)
    .single();
  if (existing.error) return toError("createNote", existing.error);
  return { ok: true, note: existing.data };
}

async function productSlug(productId: string) {
  const { data } = await createSupabaseAdminClient()
    .from("products")
    .select("slug, name")
    .eq("id", productId)
    .maybeSingle();
  return data;
}

/**
 * Uploads one product photo: checks it, turns it upright, fits it in
 * 1600×1600, converts it to WebP and drops the metadata (phone photos carry
 * GPS). Stored as `<productId>/<uuid>.webp` in the public bucket.
 */
export async function uploadProductImage(
  formData: FormData,
): Promise<ProductActionResult> {
  await requireAdmin("catalog");
  const productId = formData.get("productId");
  const file = formData.get("file");
  if (
    typeof productId !== "string" ||
    !(file instanceof File) ||
    file.size === 0 ||
    file.size > MAX_IMAGE_BYTES ||
    !IMAGE_TYPES.includes(file.type as (typeof IMAGE_TYPES)[number])
  ) {
    return { ok: false, error: "IMAGE_INVALID" };
  }

  const db = createSupabaseAdminClient();
  const product = await productSlug(productId);
  if (!product) return { ok: false, error: "PRODUCT_NOT_FOUND" };
  const { data: existing, error: countError } = await db
    .from("product_images")
    .select("sort_order")
    .eq("product_id", productId);
  if (countError) return toError("uploadProductImage", countError);
  if (existing.length >= MAX_IMAGES) return { ok: false, error: "IMAGE_LIMIT" };

  let image: { data: Buffer; info: OutputInfo };
  try {
    image = await sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 50_000_000,
    })
      .rotate()
      .resize({
        width: 1600,
        height: 1600,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return { ok: false, error: "IMAGE_INVALID" };
  }

  const path = `${productId}/${crypto.randomUUID()}.webp`;
  const upload = await db.storage
    .from(BUCKET)
    .upload(path, image.data, { contentType: "image/webp", upsert: false });
  if (upload.error) {
    console.error("Image upload failed", upload.error.name);
    return { ok: false, error: "SERVER_ERROR" };
  }

  const { error } = await db.from("product_images").insert({
    product_id: productId,
    path,
    alt: product.name,
    width: image.info.width,
    height: image.info.height,
    sort_order: Math.max(-1, ...existing.map((i) => i.sort_order)) + 1,
  });
  if (error) {
    await db.storage.from(BUCKET).remove([path]);
    return toError("uploadProductImage", error);
  }

  expireCatalog(product.slug);
  refresh();
  return { ok: true };
}

async function imageWithProduct(imageId: string) {
  const { data } = await createSupabaseAdminClient()
    .from("product_images")
    .select("id, path, product_id, products (slug)")
    .eq("id", imageId)
    .maybeSingle();
  return data;
}

export async function deleteProductImage(
  imageId: string,
): Promise<ProductActionResult> {
  await requireAdmin("catalog");
  const image = await imageWithProduct(imageId);
  if (!image) return { ok: false, error: "INVALID_INPUT" };
  const db = createSupabaseAdminClient();
  const { error } = await db.from("product_images").delete().eq("id", imageId);
  if (error) return toError("deleteProductImage", error);
  // Files in public/ (the default images) are shared: never delete those.
  if (!image.path.startsWith("/")) {
    await db.storage.from(BUCKET).remove([image.path]);
  }
  expireCatalog(image.products?.slug);
  refresh();
  return { ok: true };
}

/** Moves a photo one place earlier or later. The first one is the main photo. */
export async function moveProductImage(
  imageId: string,
  direction: -1 | 1,
): Promise<ProductActionResult> {
  await requireAdmin("catalog");
  const image = await imageWithProduct(imageId);
  if (!image || (direction !== -1 && direction !== 1)) {
    return { ok: false, error: "INVALID_INPUT" };
  }
  const db = createSupabaseAdminClient();
  const { data: images, error } = await db
    .from("product_images")
    .select("id")
    .eq("product_id", image.product_id)
    .order("sort_order")
    .order("id");
  if (error) return toError("moveProductImage", error);

  const ids = images.map((i) => i.id);
  const from = ids.indexOf(imageId);
  const to = from + direction;
  if (to < 0 || to >= ids.length) return { ok: true };
  [ids[from], ids[to]] = [ids[to]!, ids[from]!];

  const results = await Promise.all(
    ids.map((id, i) =>
      db.from("product_images").update({ sort_order: i }).eq("id", id),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) return toError("moveProductImage", failed.error);

  expireCatalog(image.products?.slug);
  refresh();
  return { ok: true };
}

export async function updateProductImageAlt(
  imageId: string,
  alt: string,
): Promise<ProductActionResult> {
  await requireAdmin("catalog");
  const clean = alt.trim();
  if (clean.length < 1 || clean.length > 200) {
    return { ok: false, error: "INVALID_INPUT" };
  }
  const image = await imageWithProduct(imageId);
  if (!image) return { ok: false, error: "INVALID_INPUT" };
  const { error } = await createSupabaseAdminClient()
    .from("product_images")
    .update({ alt: clean })
    .eq("id", imageId);
  if (error) return toError("updateProductImageAlt", error);
  expireCatalog(image.products?.slug);
  refresh();
  return { ok: true };
}
