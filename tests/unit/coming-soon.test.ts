import { describe, expect, it } from "vitest";

import {
  comingSoonAction,
  isBeforeLaunch,
  isComingSoonHost,
  parseComingSoonHosts,
} from "@/lib/coming-soon";

describe("coming soon gate", () => {
  const hosts = parseComingSoonHosts(
    " ayadscentlab.com, WWW.ayadscentlab.com ,",
  );

  it("parses the comma list, lowercased", () => {
    expect(hosts).toEqual(["ayadscentlab.com", "www.ayadscentlab.com"]);
    expect(parseComingSoonHosts(undefined)).toEqual([]);
    expect(parseComingSoonHosts("")).toEqual([]);
  });

  it("matches only the listed hosts, ignoring case and port", () => {
    expect(isComingSoonHost("ayadscentlab.com", hosts)).toBe(true);
    expect(isComingSoonHost("WWW.AyadScentLab.com:443", hosts)).toBe(true);
    expect(isComingSoonHost("scent-lab-eight.vercel.app", hosts)).toBe(false);
    expect(isComingSoonHost(null, hosts)).toBe(false);
    expect(isComingSoonHost("ayadscentlab.com", [])).toBe(false);
  });

  it("shows the page at /, keeps staff and API routes, sends the rest home", () => {
    expect(comingSoonAction("/")).toBe("rewrite");
    expect(comingSoonAction("/sitemap.xml")).toBe("rewrite");
    expect(comingSoonAction("/coming-soon")).toBe("pass");
    expect(comingSoonAction("/coming-soon/opengraph-image-1a2b3c")).toBe(
      "pass",
    );
    expect(comingSoonAction("/opengraph-image")).toBe("pass");
    expect(comingSoonAction("/twitter-image-x9y8")).toBe("pass");
    expect(comingSoonAction("/admin")).toBe("pass");
    expect(comingSoonAction("/admin/orders")).toBe("pass");
    expect(comingSoonAction("/api/invoices/abc")).toBe("pass");
    expect(comingSoonAction("/shop")).toBe("redirect");
    expect(comingSoonAction("/product/oud-royale")).toBe("redirect");
    expect(comingSoonAction("/opengraph-images")).toBe("redirect");
    expect(comingSoonAction("/administrator")).toBe("redirect");
  });

  it("stays closed until the launch moment, read with its offset", () => {
    const launchAt = "2026-12-23T10:00:00+05:30";
    const launch = Date.parse("2026-12-23T04:30:00Z");
    expect(isBeforeLaunch(launch - 1000, launchAt)).toBe(true);
    expect(isBeforeLaunch(launch, launchAt)).toBe(false);
    expect(isBeforeLaunch(launch + 1000, launchAt)).toBe(false);
  });
});
