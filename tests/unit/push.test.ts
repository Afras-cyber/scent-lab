import { describe, expect, it } from "vitest";

import { deviceLabel } from "@/features/push/device-label";
import { pushPayload } from "@/features/push/payload";
import { pushSubscriptionSchema } from "@/features/push/schemas";

const subscription = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
  keys: { p256dh: "BNcR-key", auth: "tBHI-auth" },
};

describe("pushSubscriptionSchema", () => {
  it("accepts a browser subscription", () => {
    expect(pushSubscriptionSchema.safeParse(subscription).success).toBe(true);
  });

  it("refuses plain http and missing keys", () => {
    expect(
      pushSubscriptionSchema.safeParse({
        ...subscription,
        endpoint: "http://push.example/abc",
      }).success,
    ).toBe(false);
    expect(
      pushSubscriptionSchema.safeParse({
        endpoint: subscription.endpoint,
        keys: { p256dh: "x" },
      }).success,
    ).toBe(false);
  });
});

describe("pushPayload", () => {
  it("tags by order and links to the order page", () => {
    expect(
      pushPayload("order-uuid", "AYD-10482", {
        title: "New order AYD-10482",
        body: "Nimali · Rs 3,490 · Cash on delivery",
      }),
    ).toEqual({
      title: "New order AYD-10482",
      body: "Nimali · Rs 3,490 · Cash on delivery",
      tag: "order-uuid",
      url: "/admin/orders/AYD-10482",
    });
  });
});

describe("deviceLabel", () => {
  it("names common browsers and systems", () => {
    expect(
      deviceLabel(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
      ),
    ).toBe("Chrome on Android");
    expect(
      deviceLabel(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
      ),
    ).toBe("Safari on iPhone");
    expect(
      deviceLabel(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
      ),
    ).toBe("Edge on Windows");
  });

  it("returns an empty label for unknown agents", () => {
    expect(deviceLabel("curl/8.0")).toBe("");
  });
});
