"use server";

import { refresh, updateTag } from "next/cache";

import { CATALOG_TAGS } from "@/features/catalog/queries";
import { requireAdmin } from "@/lib/auth/guards";
import { toWebp } from "@/lib/image-processing";
import { isUploadableImage } from "@/lib/image-types";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  saveCollectionSchema,
  type CollectionActionError,
  type CollectionActionResult,
  type SaveCollectionInput,
} from "./schemas";

// Collection images share the public products bucket (resolveImagePath reads
// from it); the prefix keeps them apart from `<productId>/` folders.
const BUCKET = "products";

// Product cards and pages show collection names, so both caches expire.
// Offers on a collection cover its products and link to its page.
function expireCatalog() {
  updateTag(CATALOG_TAGS.collections);
  updateTag(CATALOG_TAGS.products);
  updateTag(CATALOG_TAGS.offers);
}

function serverError(
  action: string,
  error: { code: string },
): { ok: false; error: CollectionActionError } {
  console.error(`${action} failed`, error.code);
  return { ok: false, error: "SERVER_ERROR" };
}

/** Uploaded images are removed; files in public/ (the defaults) are shared. */
async function removeStoredImage(path: string | null) {
  if (!path || path.startsWith("/")) return;
  const { error } = await createSupabaseAdminClient()
    .storage.from(BUCKET)
    .remove([path]);
  // Leftover files only cost storage.
  if (error) console.error("Image cleanup failed", error.name);
}

/** Creates or updates a collection's name, URL name, description and state. */
export async function saveCollection(
  input: SaveCollectionInput,
): Promise<CollectionActionResult<{ id: string }>> {
  await requireAdmin("catalog");
  const parsed = saveCollectionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const { id, ...v } = parsed.data;
  const row = {
    name: v.name,
    slug: v.slug,
    description: v.description || null,
    is_active: v.isActive,
  };

  const db = createSupabaseAdminClient();
  let result;
  if (id) {
    result = await db
      .from("collections")
      .update(row)
      .eq("id", id)
      .select("id")
      .maybeSingle();
  } else {
    // New collections go last.
    const { data: last } = await db
      .from("collections")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    result = await db
      .from("collections")
      .insert({ ...row, sort_order: (last?.sort_order ?? 0) + 1 })
      .select("id")
      .single();
  }
  if (result.error) {
    if (result.error.code === "23505")
      return { ok: false, error: "SLUG_TAKEN" };
    return serverError("saveCollection", result.error);
  }
  if (!result.data) return { ok: false, error: "COLLECTION_NOT_FOUND" };

  expireCatalog();
  refresh();
  return { ok: true, id: result.data.id };
}

/** Deletes a collection. Its products stay; only the links go. */
export async function deleteCollection(
  id: string,
): Promise<CollectionActionResult> {
  await requireAdmin("catalog");
  const { data, error } = await createSupabaseAdminClient()
    .from("collections")
    .delete()
    .eq("id", id)
    .select("image_path")
    .maybeSingle();
  if (error) return serverError("deleteCollection", error);
  if (!data) return { ok: false, error: "COLLECTION_NOT_FOUND" };
  await removeStoredImage(data.image_path);
  expireCatalog();
  return { ok: true };
}

/** Moves a collection one place earlier or later in the shop's order. */
export async function moveCollection(
  id: string,
  direction: -1 | 1,
): Promise<CollectionActionResult> {
  await requireAdmin("catalog");
  if (direction !== -1 && direction !== 1) {
    return { ok: false, error: "INVALID_INPUT" };
  }
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("collections")
    .select("id")
    .order("sort_order")
    .order("name");
  if (error) return serverError("moveCollection", error);

  const ids = data.map((c) => c.id);
  const from = ids.indexOf(id);
  if (from === -1) return { ok: false, error: "COLLECTION_NOT_FOUND" };
  const to = from + direction;
  if (to < 0 || to >= ids.length) return { ok: true };
  [ids[from], ids[to]] = [ids[to]!, ids[from]!];

  // Renumbers all of them, which also repairs ties from the seed or old edits.
  const results = await Promise.all(
    ids.map((cid, i) =>
      db
        .from("collections")
        .update({ sort_order: i + 1 })
        .eq("id", cid),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) return serverError("moveCollection", failed.error);

  expireCatalog();
  refresh();
  return { ok: true };
}

/**
 * Sets the collection's image (replacing any earlier upload): upright, fit
 * in 1200×1200, WebP without metadata, stored as
 * `collections/<collectionId>/<uuid>.webp`.
 */
export async function uploadCollectionImage(
  formData: FormData,
): Promise<CollectionActionResult> {
  await requireAdmin("catalog");
  const collectionId = formData.get("collectionId");
  const file = formData.get("file");
  if (typeof collectionId !== "string" || !isUploadableImage(file)) {
    return { ok: false, error: "IMAGE_INVALID" };
  }

  const db = createSupabaseAdminClient();
  const { data: collection } = await db
    .from("collections")
    .select("image_path")
    .eq("id", collectionId)
    .maybeSingle();
  if (!collection) return { ok: false, error: "COLLECTION_NOT_FOUND" };

  const image = await toWebp(file, 1200);
  if (!image) return { ok: false, error: "IMAGE_INVALID" };

  const path = `collections/${collectionId}/${crypto.randomUUID()}.webp`;
  const upload = await db.storage
    .from(BUCKET)
    .upload(path, image.data, { contentType: "image/webp", upsert: false });
  if (upload.error) {
    console.error("Image upload failed", upload.error.name);
    return { ok: false, error: "SERVER_ERROR" };
  }

  const { error } = await db
    .from("collections")
    .update({ image_path: path })
    .eq("id", collectionId);
  if (error) {
    await removeStoredImage(path);
    return serverError("uploadCollectionImage", error);
  }
  await removeStoredImage(collection.image_path);

  expireCatalog();
  refresh();
  return { ok: true };
}

/** Clears the image; the shop then shows the default bottle. */
export async function removeCollectionImage(
  collectionId: string,
): Promise<CollectionActionResult> {
  await requireAdmin("catalog");
  const db = createSupabaseAdminClient();
  const { data: collection } = await db
    .from("collections")
    .select("image_path")
    .eq("id", collectionId)
    .maybeSingle();
  if (!collection) return { ok: false, error: "COLLECTION_NOT_FOUND" };

  const { error } = await db
    .from("collections")
    .update({ image_path: null })
    .eq("id", collectionId);
  if (error) return serverError("removeCollectionImage", error);
  await removeStoredImage(collection.image_path);

  expireCatalog();
  refresh();
  return { ok: true };
}
