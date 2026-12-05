import { describe, expect, it } from "vitest";

import { formatLKR, formatTimeAgo } from "@/lib/format";

describe("formatLKR", () => {
  it.each([
    [3490, "Rs 3,490"],
    [0, "Rs 0"],
    [125000, "Rs 125,000"],
    [999.6, "Rs 1,000"],
  ])("%d → %s", (amount, expected) => {
    expect(formatLKR(amount)).toBe(expected);
  });
});

describe("formatTimeAgo", () => {
  const now = Date.parse("2026-12-05T12:00:00Z");
  const ago = (ms: number) => new Date(now - ms).toISOString();
  const min = 60_000;

  it("counts minutes, hours and days", () => {
    expect(formatTimeAgo(ago(20_000), now)).toBe("now");
    expect(formatTimeAgo(ago(5 * min), now)).toBe("5 min ago");
    expect(formatTimeAgo(ago(3 * 60 * min), now)).toBe("3 hr ago");
    expect(formatTimeAgo(ago(26 * 60 * min), now)).toBe("yesterday");
    expect(formatTimeAgo(ago(3 * 24 * 60 * min), now)).toBe("3 days ago");
  });

  it("shows the date after a week", () => {
    expect(formatTimeAgo(ago(10 * 24 * 60 * min), now)).toMatch(/2026/);
  });
});
