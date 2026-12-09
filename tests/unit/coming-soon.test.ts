import { describe, expect, it } from "vitest";

import {
  comingSoonAction,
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
    expect(comingSoonAction("/coming-soon")).toBe("pass");
    expect(comingSoonAction("/admin")).toBe("pass");
    expect(comingSoonAction("/admin/orders")).toBe("pass");
    expect(comingSoonAction("/api/invoices/abc")).toBe("pass");
    expect(comingSoonAction("/shop")).toBe("redirect");
    expect(comingSoonAction("/product/oud-royale")).toBe("redirect");
    expect(comingSoonAction("/sitemap.xml")).toBe("redirect");
    expect(comingSoonAction("/administrator")).toBe("redirect");
  });
});
