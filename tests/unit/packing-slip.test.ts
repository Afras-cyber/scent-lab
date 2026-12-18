import { describe, expect, it } from "vitest";

import {
  parseSlipSize,
  slipItems,
  SLIP_SIZES,
  textStep,
} from "@/features/orders/slip";

const items = (count: number, quantity = 1) =>
  Array.from({ length: count }, (_, i) => ({ id: `i${i}`, quantity }));

describe("slipItems", () => {
  it("shows every item when they fit", () => {
    const r = slipItems(items(5), 5);
    expect(r.shown).toHaveLength(5);
    expect(r.more).toBeNull();
    expect(r.totals).toEqual({ lines: 5, pieces: 5 });
  });

  it("turns the last row into '+ N more' when one too many", () => {
    const r = slipItems(items(6), 5);
    expect(r.shown).toHaveLength(4);
    expect(r.more).toEqual({ lines: 2, pieces: 2 });
  });

  it("counts lines and pieces for many items", () => {
    const r = slipItems(items(24, 2), SLIP_SIZES.a5.maxRows);
    expect(r.shown).toHaveLength(4);
    expect(r.more).toEqual({ lines: 20, pieces: 40 });
    expect(r.totals).toEqual({ lines: 24, pieces: 48 });
  });

  it("lists no rows on A6, so every item is on the full list", () => {
    const r = slipItems(items(3, 2), SLIP_SIZES.a6.maxRows);
    expect(r.shown).toHaveLength(0);
    expect(r.more).toEqual({ lines: 3, pieces: 6 });
  });
});

describe("parseSlipSize", () => {
  it("accepts a6 and falls back to a5", () => {
    expect(parseSlipSize("a6")).toBe("a6");
    expect(parseSlipSize("a5")).toBe("a5");
    expect(parseSlipSize("a4")).toBe("a5");
    expect(parseSlipSize(undefined)).toBe("a5");
    expect(parseSlipSize(["a6"])).toBe("a5");
  });
});

describe("textStep", () => {
  it("steps down for long text", () => {
    expect(textStep("Nimal Perera", [28, 40])).toBe(0);
    expect(textStep("x".repeat(30), [28, 40])).toBe(1);
    expect(textStep("x".repeat(41), [28, 40])).toBe(2);
  });
});
