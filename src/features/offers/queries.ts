import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { LiveOffer, LiveOffers } from "./types";

export const OFFERS_TAG = "offers";

// Longest the answer is kept before checking again, even with no start or
// end coming up (staff edits call updateTag anyway).
const MAX_REVALIDATE_SECONDS = 300;

const liveOffersSchema = z.object({
  offers: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      title: z.string(),
      discount_type: z.enum(["percent", "fixed"]),
      discount_value: z.number().int(),
      scope: z.enum(["all", "collections", "products"]),
      starts_at: z.string().nullable(),
      ends_at: z.string(),
      show_in_bar: z.boolean(),
      updated_at: z.string(),
      product_ids: z.array(z.string()).nullable(),
      collection_slugs: z.array(z.string()),
    }),
  ),
  next_change_at: z.string().nullable(),
});

/**
 * Live offers in priority order. Kept out of the hours-long catalog cache:
 * it is cached only until the next offer starts or ends (at most 5 minutes),
 * so prices switch on time. Only live offers come back; scheduled ones stay
 * private until they start.
 */
export async function getLiveOffers(): Promise<LiveOffers> {
  "use cache";
  cacheTag(OFFERS_TAG);

  const { data, error } = await createSupabaseServerClient().rpc("live_offers");
  if (error) throw new Error(`getLiveOffers: ${error.message}`);
  const parsed = liveOffersSchema.parse(data);

  const untilChange = parsed.next_change_at
    ? Math.ceil((Date.parse(parsed.next_change_at) - Date.now()) / 1000)
    : MAX_REVALIDATE_SECONDS;
  // expire and stale stay at their defaults, so this never becomes a
  // request-time hole (see cacheLife "Prerendering behavior").
  cacheLife({
    revalidate: Math.min(Math.max(untilChange, 1), MAX_REVALIDATE_SECONDS),
  });

  return {
    offers: parsed.offers.map((o): LiveOffer => ({
      id: o.id,
      slug: o.slug,
      title: o.title,
      discountType: o.discount_type,
      discountValue: o.discount_value,
      scope: o.scope,
      startsAt: o.starts_at,
      endsAt: o.ends_at,
      showInBar: o.show_in_bar,
      updatedAt: o.updated_at,
      productIds: o.product_ids,
      collectionSlugs: o.collection_slugs,
    })),
    nextChangeAt: parsed.next_change_at,
  };
}

/** The offer the storefront bar shows: the first live one marked for it. */
export async function getBarOffer(): Promise<LiveOffer | null> {
  const { offers } = await getLiveOffers();
  return offers.find((o) => o.showInBar) ?? null;
}
