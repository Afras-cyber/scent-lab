import { describe, expect, it } from "vitest";

import { ordersSearchHref } from "@/components/admin/order-search-href";

describe("ordersSearchHref", () => {
  it("opens the whole list for an empty search", () => {
    expect(ordersSearchHref("   ")).toBe("/admin/orders");
  });

  it("tidies order codes", () => {
    expect(ordersSearchHref("ayd 10482")).toBe("/admin/orders?q=AYD-10482");
    expect(ordersSearchHref("10482")).toBe("/admin/orders?q=AYD-10482");
  });

  it("passes names and phones through, encoded", () => {
    expect(ordersSearchHref(" Nimali Perera ")).toBe(
      "/admin/orders?q=Nimali%20Perera",
    );
    expect(ordersSearchHref("+94 77 123 4567")).toBe(
      "/admin/orders?q=%2B94%2077%20123%204567",
    );
  });
});
