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
  ...over,
});

describe("deliverySettingsSchema", () => {
  it("accepts whole-rupee fees and trims delivery times", () => {
    const result = deliverySettingsSchema.safeParse({
      freeThreshold: 0,
      zones: [zone({ estimatedDays: " Next day " })],
    });
    expect(result.data?.zones[0]?.estimatedDays).toBe("Next day");
  });

  it("rejects fractions, negatives and empty times", () => {
    for (const bad of [
      { freeThreshold: 99.5, zones: [zone()] },
      { freeThreshold: 5000, zones: [zone({ fee: -1 })] },
      { freeThreshold: 5000, zones: [zone({ estimatedDays: "  " })] },
      { freeThreshold: Number.NaN, zones: [zone()] },
    ]) {
      expect(deliverySettingsSchema.safeParse(bad).success).toBe(false);
    }
  });

  it("keeps at least one district on", () => {
    const result = deliverySettingsSchema.safeParse({
      freeThreshold: 5000,
      zones: [zone({ isActive: false })],
    });
    expect(result.error?.issues[0]?.path).toEqual(["zones"]);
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
