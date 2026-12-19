import { z } from "zod";

// A browser's push subscription (`PushSubscription.toJSON()`), as the bell
// sends it. Limits match the `push_subscriptions` checks.

export const pushSubscriptionSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(1000),
  keys: z.object({
    p256dh: z.string().min(1).max(200),
    auth: z.string().min(1).max(100),
  }),
});

export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

export const pushDeviceSchema = z.string().trim().max(60);

export type PushActionResult =
  { ok: true } | { ok: false; error: "INVALID_INPUT" | "SERVER_ERROR" };
