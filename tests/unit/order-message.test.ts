import { describe, expect, it } from "vitest";

import {
  buildOrderConfirmMessage,
  ORDER_MESSAGE_MAX,
  type OrderMessageInput,
} from "@/lib/whatsapp/order-message";

const order: OrderMessageInput = {
  code: "AYD-10482",
  name: "Nimal Perera",
  city: "Dehiwala",
  district: "Colombo",
  deliveryMethod: "courier",
  paymentMethod: "bank_transfer",
  hasSlip: true,
  subtotal: 6980,
  discount: 0,
  deliveryFee: 350,
  handlingFee: 0,
  total: 7330,
  items: [
    {
      name: "Oud Royale",
      label: "50ml",
      quantity: 2,
      price: 3490,
      slug: "oud-royale",
    },
  ],
};

describe("buildOrderConfirmMessage", () => {
  it("lists the order, items with links, delivery, payment and total", () => {
    expect(buildOrderConfirmMessage(order)).toBe(
      [
        "*New order AYD-10482*",
        "",
        "Hello AYAD, I placed an order on the website. Please confirm.",
        "",
        "*Name:* Nimal Perera",
        "",
        "*Items*",
        "1. Oud Royale (50ml) × 2 = Rs 6,980",
        "   https://ayadscentlab.com/product/oud-royale",
        "",
        "*Subtotal:* Rs 6,980",
        "*Delivery:* Courier to Dehiwala, Colombo · Rs 350",
        "*Payment:* Direct bank transfer, slip uploaded",
        "────────────────",
        "*Total:* Rs 7,330",
      ].join("\n"),
    );
  });

  it("adds the offer savings after the subtotal when there were any", () => {
    expect(buildOrderConfirmMessage({ ...order, discount: 776 })).toContain(
      "*Subtotal:* Rs 6,980\n*Offer savings:* Rs 776\n*Delivery:*",
    );
  });

  it("says FREE for free courier delivery", () => {
    expect(
      buildOrderConfirmMessage({ ...order, deliveryFee: 0, total: 6980 }),
    ).toContain("*Delivery:* Courier to Dehiwala, Colombo · FREE");
  });

  it("names Cash on Delivery without a slip", () => {
    const text = buildOrderConfirmMessage({
      ...order,
      paymentMethod: "cod",
      hasSlip: false,
    });
    expect(text).toContain("*Payment:* Cash on Delivery\n");
    expect(text).not.toContain("slip");
  });

  it("adds handling charges before the payment line when there are any", () => {
    expect(
      buildOrderConfirmMessage({
        ...order,
        paymentMethod: "cod",
        hasSlip: false,
        handlingFee: 150,
        total: 7480,
      }),
    ).toContain(
      "Rs 350\n*Handling charges:* Rs 150\n*Payment:* Cash on Delivery\n────────────────\n*Total:* Rs 7,480",
    );
  });

  it("describes Flash pickup instead of a fee", () => {
    const text = buildOrderConfirmMessage({
      ...order,
      deliveryMethod: "flash",
      deliveryFee: 0,
    });
    expect(text).toContain(
      "*Delivery:* Flash, I'll book an Uber or PickMe pickup",
    );
    expect(text).not.toContain("Courier");
  });

  it("leaves out the link when the product slug wasn't kept", () => {
    const text = buildOrderConfirmMessage({
      ...order,
      items: [{ ...order.items[0]!, slug: null }],
    });
    expect(text).not.toContain("https://");
    expect(text).toContain(
      "1. Oud Royale (50ml) × 2 = Rs 6,980\n\n*Subtotal:*",
    );
  });

  it("never includes the street address or phone", () => {
    const text = buildOrderConfirmMessage(order);
    expect(text).not.toMatch(/\+94|Galle Road/);
  });

  it("stops listing items with '+ N more' before getting too long", () => {
    const items = Array.from({ length: 30 }, (_, i) => ({
      name: `Perfume number ${i + 1} with a long name`,
      label: "100ml",
      quantity: 1,
      price: 4990,
      slug: `perfume-number-${i + 1}-with-a-long-name`,
    }));
    const text = buildOrderConfirmMessage({ ...order, items });
    expect(text.length).toBeLessThanOrEqual(ORDER_MESSAGE_MAX);
    const listed = text.match(/^\d+\. /gm)?.length ?? 0;
    expect(listed).toBeGreaterThan(5);
    expect(listed).toBeLessThan(30);
    expect(text).toContain(`+ ${30 - listed} more`);
    expect(text.endsWith("────────────────\n*Total:* Rs 7,330")).toBe(true);
  });

  it("keeps every item when they all fit", () => {
    const items = Array.from({ length: 3 }, (_, i) => ({
      ...order.items[0]!,
      name: `Scent ${i + 1}`,
    }));
    const text = buildOrderConfirmMessage({ ...order, items });
    expect(text.match(/^\d+\. /gm)).toHaveLength(3);
    expect(text).not.toContain("more");
  });
});
