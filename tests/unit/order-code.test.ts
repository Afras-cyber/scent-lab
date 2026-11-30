import { describe, expect, it } from "vitest";

import { ORDER_CODE_PATTERN, normalizeOrderCode } from "@/lib/order-code";

describe("normalizeOrderCode", () => {
  it.each(["AYD-10482", "ayd-10482", " AYD 10482 ", "AYD10482", "10482"])(
    "normalizes %j",
    (input) => {
      expect(normalizeOrderCode(input)).toBe("AYD-10482");
    },
  );

  it.each(["", "AYD-", "ABC-10482", "AYD-10482x", "12345678901"])(
    "rejects %j",
    (input) => {
      expect(normalizeOrderCode(input)).toBeNull();
    },
  );

  it("produces codes the pattern accepts", () => {
    expect(ORDER_CODE_PATTERN.test(normalizeOrderCode("1")!)).toBe(true);
  });
});
