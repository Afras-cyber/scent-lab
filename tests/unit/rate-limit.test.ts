import { describe, expect, it } from "vitest";

import { getClientIp } from "@/lib/rate-limit-core";

describe("getClientIp", () => {
  it("prefers x-real-ip", () => {
    const headers = new Headers({
      "x-real-ip": "203.0.113.7",
      "x-forwarded-for": "198.51.100.1",
    });
    expect(getClientIp(headers)).toBe("203.0.113.7");
  });

  it("takes the first x-forwarded-for entry", () => {
    const headers = new Headers({
      "x-forwarded-for": " 198.51.100.1 , 10.0.0.1",
    });
    expect(getClientIp(headers)).toBe("198.51.100.1");
  });

  it("falls back to unknown", () => {
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});
