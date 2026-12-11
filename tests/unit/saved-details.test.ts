import { afterEach, describe, expect, it, vi } from "vitest";

import type { DeliverySettings, DeliveryZone } from "@/features/catalog/types";
import {
  forgetDetails,
  loadSavedDetails,
  saveDetails,
} from "@/features/checkout/saved-details";
import type { CheckoutFormValues } from "@/features/checkout/schemas";

const KEY = "ayad:checkout-details";

const zones: DeliveryZone[] = [
  { district: "Colombo", fee: 350, estimatedDays: "1–2", flashAvailable: true },
  { district: "Galle", fee: 450, estimatedDays: "2–4", flashAvailable: false },
];
const settings: DeliverySettings = {
  freeDeliveryThreshold: null,
  freeDeliveryTypes: ["decant"],
  flash: { enabled: true, hours: "11 AM – 6 PM", pickupArea: "Dehiwala" },
  codHandlingFee: null,
};

const values: CheckoutFormValues = {
  name: "Nimal Perera",
  phone: "077 123 4567",
  whatsappSame: true,
  whatsapp: "",
  email: "",
  district: "Colombo",
  city: "Dehiwala",
  address: "12 Galle Road",
  notes: "Ring twice",
  deliveryMethod: "courier",
  paymentMethod: "cod",
  acceptTerms: true,
};

const store = (patch: Record<string, unknown>) =>
  localStorage.setItem(KEY, JSON.stringify({ v: 1, ...values, ...patch }));

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("saved checkout details", () => {
  it("round-trips without the notes or terms", () => {
    saveDetails(values);
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    expect(raw).not.toHaveProperty("notes");
    expect(raw).not.toHaveProperty("acceptTerms");

    const saved = loadSavedDetails(zones, settings);
    expect(saved).toEqual({
      ...values,
      notes: undefined,
      acceptTerms: undefined,
    });
    expect(saved).not.toHaveProperty("notes");
  });

  it("is null when nothing is saved, after forgetting, or when corrupt", () => {
    expect(loadSavedDetails(zones, settings)).toBeNull();
    saveDetails(values);
    forgetDetails();
    expect(loadSavedDetails(zones, settings)).toBeNull();
    localStorage.setItem(KEY, "{not json");
    expect(loadSavedDetails(zones, settings)).toBeNull();
    store({ v: 2 });
    expect(loadSavedDetails(zones, settings)).toBeNull();
  });

  it("drops only the fields that fail the checkout schema", () => {
    store({ phone: "+44 7700 900123", name: 42 });
    const saved = loadSavedDetails(zones, settings);
    expect(saved).not.toHaveProperty("phone");
    expect(saved).not.toHaveProperty("name");
    expect(saved?.address).toBe("12 Galle Road");
  });

  it("drops a district that is no longer offered", () => {
    store({ district: "Atlantis" });
    expect(loadSavedDetails(zones, settings)).not.toHaveProperty("district");
  });

  it("falls back to courier where Flash is gone", () => {
    store({
      district: "Galle",
      deliveryMethod: "flash",
      paymentMethod: "bank_transfer",
    });
    expect(loadSavedDetails(zones, settings)?.deliveryMethod).toBe("courier");

    store({ deliveryMethod: "flash", paymentMethod: "bank_transfer" });
    const off = { ...settings, flash: { ...settings.flash, enabled: false } };
    expect(loadSavedDetails(zones, off)?.deliveryMethod).toBe("courier");
  });

  it("keeps Flash where it is still offered, but never with COD", () => {
    store({ deliveryMethod: "flash", paymentMethod: "cod" });
    const saved = loadSavedDetails(zones, settings);
    expect(saved?.deliveryMethod).toBe("flash");
    expect(saved).not.toHaveProperty("paymentMethod");
  });

  it("works when storage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => saveDetails(values)).not.toThrow();
    expect(loadSavedDetails(zones, settings)).toBeNull();
  });
});
