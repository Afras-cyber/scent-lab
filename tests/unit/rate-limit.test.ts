import { describe, expect, it } from "vitest";

import { createMemoryLimiter, getClientIp } from "@/lib/rate-limit-core";

describe("memory rate limiter", () => {
  it("allows the limit, blocks the next call and resets after the window", () => {
    let t = 1_000;
    const limiter = createMemoryLimiter(2, 60_000, () => t);

    expect(limiter.limit("ip-a").ok).toBe(true);
    expect(limiter.limit("ip-a").ok).toBe(true);
    expect(limiter.limit("ip-a")).toEqual({ ok: false, reset: 61_000 });
    // Other keys have their own count.
    expect(limiter.limit("ip-b").ok).toBe(true);

    t = 61_000;
    expect(limiter.limit("ip-a").ok).toBe(true);
  });

  it("reports what is left without counting, and resets a key", () => {
    const limiter = createMemoryLimiter(3, 60_000, () => 0);
    expect(limiter.remaining("ip-a")).toBe(3);
    limiter.limit("ip-a");
    expect(limiter.remaining("ip-a")).toBe(2);
    expect(limiter.remaining("ip-a")).toBe(2);
    limiter.reset("ip-a");
    expect(limiter.remaining("ip-a")).toBe(3);
  });
});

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
