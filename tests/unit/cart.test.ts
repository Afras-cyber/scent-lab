import { beforeEach, describe, expect, it } from "vitest";

import { commerceConfig } from "@/config";
import { useCartStore } from "@/features/cart/store";
import { placeOrderSchema } from "@/features/checkout/schemas";
import { normalizeLkPhone } from "@/lib/phone";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe("normalizeLkPhone", () => {
  it.each([
    ["077 123 4567", "+94771234567"],
    ["0771234567", "+94771234567"],
    ["771234567", "+94771234567"],
    ["94771234567", "+94771234567"],
    ["+94 77 123 4567", "+94771234567"],
    ["0094-77-123-4567", "+94771234567"],
    ["011 234 5678", "+94112345678"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeLkPhone(input)).toBe(expected);
  });

  it.each(["", "07712345", "077123456789", "+44 7700 900123", "0071234567"])(
    "rejects %j",
    (input) => {
      expect(normalizeLkPhone(input)).toBeNull();
    },
  );
});

describe("cart store", () => {
  beforeEach(() => useCartStore.setState({ lines: [] }));

  it("adds lines and merges repeats", () => {
    const { add } = useCartStore.getState();
    add(A);
    add(B, 2);
    add(A, 3);
    expect(useCartStore.getState().lines).toEqual([
      { variantId: A, quantity: 4 },
      { variantId: B, quantity: 2 },
    ]);
  });

  it("caps a line at maxQtyPerLine", () => {
    useCartStore.getState().add(A, 999);
    expect(useCartStore.getState().lines[0]!.quantity).toBe(
      commerceConfig.maxQtyPerLine,
    );
  });

  it("removes a line when its quantity reaches 0", () => {
    const { add, setQuantity } = useCartStore.getState();
    add(A, 2);
    setQuantity(A, 0);
    expect(useCartStore.getState().lines).toEqual([]);
  });

  it("stops adding new lines at maxLinesPerOrder", () => {
    const ids = Array.from(
      { length: commerceConfig.maxLinesPerOrder + 1 },
      (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
    );
    for (const id of ids) useCartStore.getState().add(id);
    expect(useCartStore.getState().lines).toHaveLength(
      commerceConfig.maxLinesPerOrder,
    );
  });
});

describe("placeOrderSchema", () => {
  const valid = {
    name: "Nimal Perera",
    phone: "077 123 4567",
    district: "Colombo",
    city: "Dehiwala",
    address: "12 Galle Road",
    notes: "",
    paymentMethod: "cod",
    idempotencyKey: crypto.randomUUID(),
    items: [{ variantId: A, quantity: 2 }],
  } as const;

  it("accepts a complete order", () => {
    expect(placeOrderSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["a foreign phone", { phone: "+44 7700 900123" }],
    ["no district", { district: "" }],
    ["a short address", { address: "12" }],
    ["an unknown payment method", { paymentMethod: "card" }],
    ["an empty cart", { items: [] }],
    ["a quantity over the limit", { items: [{ variantId: A, quantity: 21 }] }],
    ["a filled honeypot", { company: "Acme" }],
  ])("rejects %s", (_, patch) => {
    expect(placeOrderSchema.safeParse({ ...valid, ...patch }).success).toBe(
      false,
    );
  });
});
