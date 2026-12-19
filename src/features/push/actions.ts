"use server";

import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import {
  pushDeviceSchema,
  pushSubscriptionSchema,
  type PushActionResult,
} from "./schemas";

/**
 * Saves this device for new-order alerts. Upserts on the endpoint, so a
 * device someone else signs in on moves to them.
 */
export async function savePushSubscription(
  input: unknown,
  device: unknown,
): Promise<PushActionResult> {
  const admin = await requireAdmin("orders");
  const sub = pushSubscriptionSchema.safeParse(input);
  const label = pushDeviceSchema.safeParse(device);
  if (!sub.success || !label.success) {
    return { ok: false, error: "INVALID_INPUT" };
  }

  const { error } = await createSupabaseAdminClient()
    .from("push_subscriptions")
    .upsert(
      {
        admin_user_id: admin.id,
        endpoint: sub.data.endpoint,
        p256dh: sub.data.keys.p256dh,
        auth: sub.data.keys.auth,
        device: label.data,
      },
      { onConflict: "endpoint" },
    );
  if (error) {
    console.error("savePushSubscription failed", error.code);
    return { ok: false, error: "SERVER_ERROR" };
  }
  return { ok: true };
}

/** Stops alerts on this device (Turn off, or signing out). Own rows only. */
export async function removePushSubscription(
  endpoint: unknown,
): Promise<PushActionResult> {
  const admin = await requireAdmin();
  const parsed = pushSubscriptionSchema.shape.endpoint.safeParse(endpoint);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };

  const { error } = await createSupabaseAdminClient()
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", parsed.data)
    .eq("admin_user_id", admin.id);
  if (error) {
    console.error("removePushSubscription failed", error.code);
    return { ok: false, error: "SERVER_ERROR" };
  }
  return { ok: true };
}
