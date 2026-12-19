import { describe, expect, it } from "vitest";

import type { OrderAlertRow } from "@/features/orders/admin-queries";
import {
  alertTitle,
  firstName,
  notificationText,
  unseenOrders,
} from "@/features/orders/alerts";
import { orderAlertsSchema } from "@/features/orders/alerts-schema";

function order(id: string, overrides: Partial<OrderAlertRow> = {}) {
  return {
    id,
    code: `AYD-${id}`,
    customerName: "Nimali Perera",
    city: "Kandy",
    paymentMethod: "cod",
    deliveryMethod: "courier",
    total: 3490,
    placedAt: "2026-12-19T05:12:34.123456+00:00",
    ...overrides,
  } satisfies OrderAlertRow;
}

describe("alertTitle", () => {
  it("puts the count in front and replaces an earlier one", () => {
    expect(alertTitle(2, "Orders · AYAD Admin")).toBe(
      "(2) Orders · AYAD Admin",
    );
    expect(alertTitle(3, "(2) Orders")).toBe("(3) Orders");
  });

  it("removes the count at zero and caps it at 99+", () => {
    expect(alertTitle(0, "(4) Orders")).toBe("Orders");
    expect(alertTitle(150, "Orders")).toBe("(99+) Orders");
  });
});

describe("notificationText", () => {
  it("shows the code, first name, total and payment, never the phone", () => {
    expect(notificationText(order("10482"))).toEqual({
      title: "New order AYD-10482",
      body: "Nimali · Rs 3,490 · Cash on delivery",
    });
  });

  it("copes with extra spaces in the name", () => {
    expect(firstName("  Kasun   Silva ")).toBe("Kasun");
  });
});

describe("unseenOrders", () => {
  it("returns each order once across polls", () => {
    const seen = new Set<string>();
    expect(
      unseenOrders(seen, [order("1"), order("2")]).map((o) => o.id),
    ).toEqual(["1", "2"]);
    expect(
      unseenOrders(seen, [order("2"), order("3")]).map((o) => o.id),
    ).toEqual(["3"]);
  });
});

describe("orderAlertsSchema", () => {
  it("accepts Postgres timestamps and no cursor", () => {
    expect(
      orderAlertsSchema.safeParse({
        since: "2026-12-19T05:12:34.123456+00:00",
      }).success,
    ).toBe(true);
    expect(orderAlertsSchema.safeParse({}).success).toBe(true);
  });

  it("refuses anything else", () => {
    expect(orderAlertsSchema.safeParse({ since: "yesterday" }).success).toBe(
      false,
    );
  });
});
