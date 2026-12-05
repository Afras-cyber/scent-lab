import { describe, expect, it } from "vitest";

import {
  bannerFormSchema,
  bannerStatus,
  EMPTY_BANNER,
} from "@/features/banners/schemas";
import { colomboInputToIso, isoToColomboInput } from "@/lib/colombo-time";

describe("Sri Lanka schedule times", () => {
  it("reads datetime-local values as UTC+05:30", () => {
    expect(colomboInputToIso("2026-12-11T09:00")).toBe(
      "2026-12-11T03:30:00.000Z",
    );
    expect(colomboInputToIso("2026-12-01T02:00")).toBe(
      "2026-11-30T20:30:00.000Z",
    );
  });

  it("round-trips stored timestamps", () => {
    expect(isoToColomboInput("2026-12-11T03:30:00+00:00")).toBe(
      "2026-12-11T09:00",
    );
    expect(isoToColomboInput("2026-11-30T20:30:00Z")).toBe("2026-12-01T02:00");
  });
});

describe("bannerFormSchema", () => {
  const valid = { ...EMPTY_BANNER, title: "11.11 Sale", alt: "Sale banner" };

  it("accepts a minimal banner", () => {
    expect(bannerFormSchema.safeParse(valid).success).toBe(true);
  });

  it("allows shop paths only", () => {
    for (const ctaHref of ["/shop?sale=true", "/collections/oud", ""]) {
      expect(bannerFormSchema.safeParse({ ...valid, ctaHref }).success).toBe(
        true,
      );
    }
    for (const ctaHref of ["https://x.lk", "//evil.example", "shop", "/a b"]) {
      expect(bannerFormSchema.safeParse({ ...valid, ctaHref }).success).toBe(
        false,
      );
    }
  });

  it("needs the end after the start", () => {
    const result = bannerFormSchema.safeParse({
      ...valid,
      startsAt: "2026-12-11T09:00",
      endsAt: "2026-12-11T09:00",
    });
    expect(result.error?.issues[0]?.path).toEqual(["endsAt"]);
    expect(
      bannerFormSchema.safeParse({ ...valid, startsAt: "11/12/2026" }).success,
    ).toBe(false);
  });
});

describe("bannerStatus", () => {
  const now = new Date("2026-12-03T10:00:00Z");
  const banner = { isActive: true, startsAt: null, endsAt: null };

  it("follows the RLS rule for live banners", () => {
    expect(bannerStatus(banner, now)).toBe("live");
    expect(bannerStatus({ ...banner, isActive: false }, now)).toBe("off");
    expect(
      bannerStatus({ ...banner, startsAt: "2026-12-04T00:00:00Z" }, now),
    ).toBe("scheduled");
    expect(
      bannerStatus({ ...banner, endsAt: "2026-12-03T10:00:00Z" }, now),
    ).toBe("ended");
  });
});
