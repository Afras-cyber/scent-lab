import "server-only";

import { sendNotification, WebPushError } from "web-push";

import { siteConfig } from "@/config";
import { notificationText } from "@/features/orders/alerts";
import { canAccess } from "@/lib/auth/permissions";
import { env } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import { pushPayload } from "./payload";

/** Push is on only with both VAPID keys. */
export function pushConfigured(): boolean {
  return Boolean(env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
}

// Alerts older than a day are no use; "high" wakes a sleeping phone.
const SEND_OPTIONS = {
  TTL: 24 * 60 * 60,
  urgency: "high",
  timeout: 10_000,
} as const;

/**
 * Sends a new order to every device of every active account that can see
 * orders. Runs after the checkout response (`after()` in `placeOrder`), so
 * a failure never reaches the customer. Devices the push service reports
 * gone are deleted; nothing about the order is logged.
 */
export async function notifyNewOrder(orderId: string): Promise<void> {
  if (!pushConfigured()) return;
  const db = createSupabaseAdminClient();

  const [order, subs] = await Promise.all([
    db
      .from("orders")
      .select(
        "id, code, customer_name, city, payment_method, delivery_method, total_lkr, created_at",
      )
      .eq("id", orderId)
      .maybeSingle(),
    db
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth, admin_users!inner (role, is_active)")
      .eq("admin_users.is_active", true),
  ]);
  if (order.error || subs.error) {
    console.error(
      "notifyNewOrder failed",
      order.error?.code ?? subs.error?.code,
    );
    return;
  }
  if (!order.data) return;

  const o = order.data;
  const payload = JSON.stringify(
    pushPayload(
      o.id,
      o.code,
      notificationText({
        id: o.id,
        code: o.code,
        customerName: o.customer_name,
        city: o.city,
        paymentMethod: o.payment_method,
        deliveryMethod: o.delivery_method,
        total: o.total_lkr,
        placedAt: o.created_at,
      }),
    ),
  );
  const vapidDetails = {
    subject: siteConfig.url,
    publicKey: env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    privateKey: env.VAPID_PRIVATE_KEY!,
  };

  const targets = subs.data.filter((s) =>
    canAccess(s.admin_users.role, "orders"),
  );
  const results = await Promise.allSettled(
    targets.map((s) =>
      sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        payload,
        { ...SEND_OPTIONS, vapidDetails },
      ),
    ),
  );

  const gone: string[] = [];
  const used: string[] = [];
  results.forEach((r, i) => {
    const id = targets[i]!.id;
    if (r.status === "fulfilled") {
      used.push(id);
    } else if (
      r.reason instanceof WebPushError &&
      (r.reason.statusCode === 404 || r.reason.statusCode === 410)
    ) {
      gone.push(id);
    } else {
      const status =
        r.reason instanceof WebPushError ? r.reason.statusCode : "network";
      console.error("Push send failed", status);
    }
  });

  await Promise.all([
    gone.length ? db.from("push_subscriptions").delete().in("id", gone) : null,
    used.length
      ? db
          .from("push_subscriptions")
          .update({ last_used_at: new Date().toISOString() })
          .in("id", used)
      : null,
  ]);
}
