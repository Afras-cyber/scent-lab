import { describe, expect, it } from "vitest";

import type { DeliverySettings, DeliveryZone } from "@/features/catalog/types";
import {
  deliveryFee,
  flashAvailability,
  freeDeliverySubtotal,
  handlingFee,
} from "@/features/checkout/delivery";
import {
  checkoutFormSchema,
  placeOrderSchema,
} from "@/features/checkout/schemas";
import { slipFileProblem, sniffSlipType } from "@/lib/slip-file";

const A = "11111111-1111-4111-8111-111111111111";

describe("placeOrderSchema", () => {
  const valid = {
    name: "Nimal Perera",
    phone: "077 123 4567",
    whatsappSame: true,
    whatsapp: "",
    email: "",
    district: "Colombo",
    city: "Dehiwala",
    address: "12 Galle Road",
    notes: "",
    deliveryMethod: "courier",
    paymentMethod: "bank_transfer",
    acceptTerms: true,
    idempotencyKey: crypto.randomUUID(),
    items: [{ variantId: A, quantity: 2 }],
  } as const;

  it("accepts a complete order", () => {
    expect(placeOrderSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["flash delivery", { deliveryMethod: "flash" }],
    ["Cash on Delivery by courier", { paymentMethod: "cod" }],
    [
      "a separate WhatsApp number",
      { whatsappSame: false, whatsapp: "0712345678" },
    ],
    ["an email", { email: "nimal@example.com" }],
    ["a WhatsApp number that is ignored", { whatsapp: "nonsense" }],
  ])("accepts %s", (_, patch) => {
    expect(placeOrderSchema.safeParse({ ...valid, ...patch }).success).toBe(
      true,
    );
  });

  it.each([
    ["a foreign phone", { phone: "+44 7700 900123" }],
    ["no district", { district: "" }],
    ["a short address", { address: "12" }],
    ["no payment method", { paymentMethod: undefined }],
    [
      "Cash on Delivery with Flash",
      { paymentMethod: "cod", deliveryMethod: "flash" },
    ],
    ["store pickup (coming soon)", { deliveryMethod: "pickup" }],
    ["terms not accepted", { acceptTerms: false }],
    ["a missing WhatsApp number", { whatsappSame: false, whatsapp: "" }],
    [
      "a foreign WhatsApp number",
      { whatsappSame: false, whatsapp: "+447700900123" },
    ],
    ["a bad email", { email: "nimal@" }],
    ["an empty cart", { items: [] }],
    ["a quantity over the limit", { items: [{ variantId: A, quantity: 21 }] }],
    ["a filled honeypot", { company: "Acme" }],
  ])("rejects %s", (_, patch) => {
    expect(placeOrderSchema.safeParse({ ...valid, ...patch }).success).toBe(
      false,
    );
  });

  it("puts the Cash on Delivery with Flash error on the payment field", () => {
    const result = checkoutFormSchema.safeParse({
      ...valid,
      paymentMethod: "cod",
      deliveryMethod: "flash",
    });
    expect(result.error?.issues.map((i) => i.path.join("."))).toEqual([
      "paymentMethod",
    ]);
  });

  it("puts the WhatsApp error on the WhatsApp field", () => {
    const result = checkoutFormSchema.safeParse({
      ...valid,
      whatsappSame: false,
      whatsapp: "123",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.path.join("."))).toEqual([
      "whatsapp",
    ]);
  });
});

describe("delivery fee", () => {
  const colombo: DeliveryZone = {
    district: "Colombo",
    fee: 350,
    estimatedDays: "1–2 days",
    flashAvailable: true,
  };
  const jaffna: DeliveryZone = {
    ...colombo,
    district: "Jaffna",
    fee: 600,
    flashAvailable: false,
  };
  const flashOn: DeliverySettings = {
    freeDeliveryThreshold: 5000,
    freeDeliveryTypes: ["decant"],
    flash: { enabled: true, hours: "11 AM – 6:30 PM", pickupArea: "Dehiwala" },
    codHandlingFee: null,
  };

  it("adds handling charges to Cash on Delivery only", () => {
    const settings = { codHandlingFee: 150 };
    expect(handlingFee({ paymentMethod: "cod", settings })).toBe(150);
    expect(handlingFee({ paymentMethod: "bank_transfer", settings })).toBe(0);
    expect(handlingFee({ paymentMethod: undefined, settings })).toBe(0);
    expect(
      handlingFee({ paymentMethod: "cod", settings: { codHandlingFee: null } }),
    ).toBe(0);
  });

  it("charges the district fee below the threshold", () => {
    expect(
      deliveryFee({
        method: "courier",
        zone: jaffna,
        subtotal: 4999,
        freeDeliveryThreshold: 5000,
      }),
    ).toBe(600);
  });

  it("is free from the threshold, even before a district is chosen", () => {
    expect(
      deliveryFee({
        method: "courier",
        zone: undefined,
        subtotal: 5000,
        freeDeliveryThreshold: 5000,
      }),
    ).toBe(0);
  });

  it("charges the fee when free delivery is off", () => {
    expect(
      deliveryFee({
        method: "courier",
        zone: colombo,
        subtotal: 90000,
        freeDeliveryThreshold: null,
      }),
    ).toBe(350);
  });

  it("waits for a district below the threshold", () => {
    expect(
      deliveryFee({
        method: "courier",
        zone: undefined,
        subtotal: 100,
        freeDeliveryThreshold: 5000,
      }),
    ).toBeNull();
  });

  it("is free for Flash (the customer pays the rider)", () => {
    expect(
      deliveryFee({
        method: "flash",
        zone: colombo,
        subtotal: 100,
        freeDeliveryThreshold: 5000,
      }),
    ).toBe(0);
  });

  it("counts only the ticked product types towards free delivery", () => {
    const lines = [
      { productType: "decant" as const, price: 1500, quantity: 2 },
      { productType: "full_bottle" as const, price: 18000, quantity: 1 },
      { productType: "miniature" as const, price: 900, quantity: 1 },
    ];
    expect(freeDeliverySubtotal(lines, ["decant"])).toBe(3000);
    expect(freeDeliverySubtotal(lines, ["decant", "miniature"])).toBe(3900);
    expect(freeDeliverySubtotal(lines, [])).toBe(0);
    // A full bottle alone never reaches the minimum…
    expect(
      deliveryFee({
        method: "courier",
        zone: colombo,
        subtotal: freeDeliverySubtotal(lines.slice(1, 2), ["decant"]),
        freeDeliveryThreshold: 5000,
      }),
    ).toBe(350);
    // …but rides free once the decants do.
    expect(
      deliveryFee({
        method: "courier",
        zone: colombo,
        subtotal: freeDeliverySubtotal(
          [{ ...lines[0]!, quantity: 4 }, lines[1]!],
          ["decant"],
        ),
        freeDeliveryThreshold: 5000,
      }),
    ).toBe(0);
  });

  it("offers Flash only where staff turned it on", () => {
    expect(flashAvailability(flashOn, colombo)).toBe(true);
    expect(flashAvailability(flashOn, jaffna)).toBe(false);
    expect(flashAvailability(flashOn, undefined)).toBeNull();
    expect(
      flashAvailability(
        { ...flashOn, flash: { ...flashOn.flash, enabled: false } },
        colombo,
      ),
    ).toBe(false);
  });
});

describe("bank slip files", () => {
  const bytes = (...b: number[]) =>
    new Uint8Array([...b, ...Array(16).fill(0)]);

  it.each([
    ["JPEG", bytes(0xff, 0xd8, 0xff, 0xe0), "image/jpeg"],
    ["PNG", bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a), "image/png"],
    [
      "WebP",
      bytes(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50),
      "image/webp",
    ],
    ["PDF", bytes(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31), "application/pdf"],
  ])("recognises %s by its bytes", (_, data, type) => {
    expect(sniffSlipType(data)).toBe(type);
  });

  it.each([
    ["HTML", bytes(0x3c, 0x68, 0x74, 0x6d, 0x6c)],
    [
      "a RIFF that isn't WebP",
      bytes(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x41, 0x56, 0x49, 0x20),
    ],
    ["nothing", new Uint8Array()],
  ])("rejects %s", (_, data) => {
    expect(sniffSlipType(data)).toBeNull();
  });

  it("checks the type and size of a picked file", () => {
    const file = (size: number, type: string) =>
      new File([new Uint8Array(size)], "slip", { type });
    expect(slipFileProblem(file(1000, "image/jpeg"))).toBeNull();
    expect(slipFileProblem(file(1000, "application/pdf"))).toBeNull();
    expect(slipFileProblem(file(1000, "image/heic"))).toBe("invalid");
    expect(slipFileProblem(file(0, "image/png"))).toBe("invalid");
    expect(slipFileProblem(file(5 * 1024 * 1024 + 1, "image/png"))).toBe(
      "tooLarge",
    );
  });
});
