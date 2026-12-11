import { describe, expect, it } from "vitest";

import {
  bankDetailsSchema,
  deliverySettingsSchema,
} from "@/features/settings/schemas";

const zone = (over: object = {}) => ({
  id: "6f1c2b9e-1d7a-4c39-9a7e-2f1b3c4d5e6f",
  district: "Colombo",
  fee: 350,
  estimatedDays: "1–2 days",
  isActive: true,
  flashAvailable: false,
  ...over,
});

const flashOff = { enabled: false, hours: "", pickupArea: "" };
const base = {
  freeEnabled: true,
  freeTypes: ["decant"],
  flash: flashOff,
  codHandling: { enabled: false, fee: 0 },
};

describe("deliverySettingsSchema", () => {
  it("accepts whole-rupee fees and trims delivery times", () => {
    const result = deliverySettingsSchema.safeParse({
      ...base,
      freeThreshold: 0,
      zones: [zone({ estimatedDays: " Next day " })],
    });
    expect(result.data?.zones[0]?.estimatedDays).toBe("Next day");
  });

  it("rejects fractions, negatives and empty times", () => {
    for (const bad of [
      { ...base, freeThreshold: 99.5, zones: [zone()] },
      { ...base, freeThreshold: 5000, zones: [zone({ fee: -1 })] },
      { ...base, freeThreshold: 5000, zones: [zone({ estimatedDays: "  " })] },
      { ...base, freeThreshold: Number.NaN, zones: [zone()] },
    ]) {
      expect(deliverySettingsSchema.safeParse(bad).success).toBe(false);
    }
  });

  it("needs a counted type while free delivery is on", () => {
    const none = {
      ...base,
      freeTypes: [],
      freeThreshold: 5000,
      zones: [zone()],
    };
    expect(
      deliverySettingsSchema.safeParse(none).error?.issues[0]?.path,
    ).toEqual(["freeTypes"]);
    expect(
      deliverySettingsSchema.safeParse({ ...none, freeEnabled: false }).success,
    ).toBe(true);
    expect(
      deliverySettingsSchema.safeParse({ ...none, freeTypes: ["magnum"] })
        .success,
    ).toBe(false);
  });

  it("keeps at least one district on", () => {
    const result = deliverySettingsSchema.safeParse({
      ...base,
      freeThreshold: 5000,
      zones: [zone({ isActive: false })],
    });
    expect(result.error?.issues[0]?.path).toEqual(["zones"]);
  });

  it("takes whole-rupee handling charges", () => {
    const parse = (fee: number) =>
      deliverySettingsSchema.safeParse({
        ...base,
        codHandling: { enabled: true, fee },
        freeThreshold: 5000,
        zones: [zone()],
      }).success;
    expect(parse(150)).toBe(true);
    expect(parse(0)).toBe(true);
    expect(parse(-1)).toBe(false);
    expect(parse(12.5)).toBe(false);
  });

  it("needs hours and a pickup area while Flash is on", () => {
    const result = deliverySettingsSchema.safeParse({
      ...base,
      flash: { enabled: true, hours: " ", pickupArea: "" },
      freeThreshold: 5000,
      zones: [zone({ flashAvailable: true })],
    });
    expect(result.error?.issues.map((i) => i.path)).toEqual([
      ["flash", "hours"],
      ["flash", "pickupArea"],
    ]);
    expect(
      deliverySettingsSchema.safeParse({
        ...base,
        flash: {
          enabled: true,
          hours: "11 AM – 6:30 PM",
          pickupArea: "Mawanella",
        },
        freeThreshold: 5000,
        zones: [zone({ flashAvailable: true })],
      }).success,
    ).toBe(true);
  });
});

describe("bankDetailsSchema", () => {
  it("allows empty fields (config fallback) and account number formats", () => {
    expect(
      bankDetailsSchema.safeParse({
        bankName: "",
        accountName: "",
        accountNumber: "8000 576-266",
        branch: "",
      }).success,
    ).toBe(true);
    expect(
      bankDetailsSchema.safeParse({
        bankName: "",
        accountName: "",
        accountNumber: "IBAN?",
        branch: "",
      }).success,
    ).toBe(false);
  });
});
