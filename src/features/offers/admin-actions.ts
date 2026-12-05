"use server";

import { refresh, updateTag } from "next/cache";

import { requireAdmin } from "@/lib/auth/guards";
import { colomboInputToIso } from "@/lib/colombo-time";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import { OFFERS_TAG } from "./queries";
import {
  OFFER_ACTION_ERRORS,
  saveOfferSchema,
  type OfferActionError,
  type OfferActionResult,
  type SaveOfferInput,
} from "./schemas";

// The storefront prices the catalog with live offers outside the products
// cache (catalog/queries.ts), so expiring the offers tag reprices every card,
// product page and the offer bar on the next request.
function expireOffers() {
  updateTag(OFFERS_TAG);
}

function toError(
  action: string,
  error: { code: string; message: string },
): { ok: false; error: OfferActionError } {
  const code: OfferActionError =
    OFFER_ACTION_ERRORS.find((c) => c === error.message) ?? "SERVER_ERROR";
  if (code === "SERVER_ERROR") console.error(`${action} failed`, error.code);
  return { ok: false, error: code };
}

/** Creates or updates an offer with the collections or products it covers. */
export async function saveOffer(
  input: SaveOfferInput,
): Promise<OfferActionResult<{ id: string }>> {
  const admin = await requireAdmin("catalog");
  const parsed = saveOfferSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const v = parsed.data;

  const { data, error } = await createSupabaseAdminClient().rpc("save_offer", {
    // null creates an offer; the generated types don't model nullable args.
    p_offer_id: v.id ?? (null as unknown as string),
    p_offer: {
      slug: v.slug,
      title: v.title,
      discount_type: v.discountType,
      discount_value: v.discountValue,
      scope: v.scope,
      starts_at: v.startsAt ? colomboInputToIso(v.startsAt) : null,
      ends_at: colomboInputToIso(v.endsAt),
      is_active: v.isActive,
      show_in_bar: v.showInBar,
    },
    p_collection_ids: v.collectionIds,
    p_product_ids: v.productIds,
    p_admin_id: admin.id,
  });
  if (error) return toError("saveOffer", error);

  expireOffers();
  refresh();
  return { ok: true, id: (data as { offer_id: string }).offer_id };
}

/** Moves an offer one place up or down in priority. */
export async function moveOffer(
  id: string,
  direction: -1 | 1,
): Promise<OfferActionResult> {
  await requireAdmin("catalog");
  if (direction !== -1 && direction !== 1) {
    return { ok: false, error: "INVALID_INPUT" };
  }
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("offers")
    .select("id")
    .order("sort_order")
    .order("created_at");
  if (error) return toError("moveOffer", error);

  const ids = data.map((o) => o.id);
  const from = ids.indexOf(id);
  if (from === -1) return { ok: false, error: "OFFER_NOT_FOUND" };
  const to = from + direction;
  if (to < 0 || to >= ids.length) return { ok: true };
  [ids[from], ids[to]] = [ids[to]!, ids[from]!];

  const results = await Promise.all(
    ids.map((oid, i) =>
      db
        .from("offers")
        .update({ sort_order: i + 1 })
        .eq("id", oid),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) return toError("moveOffer", failed.error);

  expireOffers();
  refresh();
  return { ok: true };
}

/**
 * Deletes an offer. Orders keep what they were charged: order_items hold the
 * offer's title and the list price, and their offer_id is set to null.
 */
export async function deleteOffer(id: string): Promise<OfferActionResult> {
  await requireAdmin("catalog");
  const { data, error } = await createSupabaseAdminClient()
    .from("offers")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return toError("deleteOffer", error);
  if (!data) return { ok: false, error: "OFFER_NOT_FOUND" };
  expireOffers();
  return { ok: true };
}
