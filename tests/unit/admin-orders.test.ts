import { describe, expect, it } from "vitest";

import { parseOrderListParams } from "@/features/orders/schemas";
import { isClosed, nextStatuses } from "@/features/orders/status";
import { waCustomerLink } from "@/lib/whatsapp/link";

// Mirrors update_order_status (pgTAP covers the SQL side).
describe("nextStatuses", () => {
  it("moves forward, skipping steps, and can cancel before dispatch", () => {
    expect(nextStatuses("pending")).toEqual([
      "confirmed",
      "packed",
      "dispatched",
      "delivered",
      "cancelled",
    ]);
    expect(nextStatuses("packed")).toEqual([
      "dispatched",
      "delivered",
      "cancelled",
    ]);
  });

  it("can return once dispatched", () => {
    expect(nextStatuses("dispatched")).toEqual(["delivered", "returned"]);
    expect(nextStatuses("delivered")).toEqual(["returned"]);
  });

  it("keeps closed orders closed", () => {
    expect(nextStatuses("cancelled")).toEqual([]);
    expect(nextStatuses("returned")).toEqual([]);
    expect(isClosed("returned")).toBe(true);
    expect(isClosed("delivered")).toBe(false);
  });
});

describe("parseOrderListParams", () => {
  it("reads valid filters", () => {
    expect(
      parseOrderListParams({
        status: "pending",
        payment: "awaiting_verification",
        q: " 0771234567 ",
        page: "3",
      }),
    ).toEqual({
      status: "pending",
      payment: "awaiting_verification",
      q: "0771234567",
      page: 3,
    });
  });

  it("drops anything unexpected instead of failing", () => {
    expect(
      parseOrderListParams({ status: "shipped", payment: ["x"], page: "-2" }),
    ).toEqual({ status: undefined, payment: undefined, q: undefined, page: 1 });
  });
});

describe("waCustomerLink", () => {
  it("opens a chat with the customer's number", () => {
    expect(waCustomerLink("+94771234567", "Hi & bye")).toBe(
      "https://wa.me/94771234567?text=Hi%20%26%20bye",
    );
  });
});
