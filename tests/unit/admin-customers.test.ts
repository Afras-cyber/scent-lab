import { describe, expect, it } from "vitest";

import { customersHref } from "@/components/admin/customers/customers-href";
import { csvCell, toCsv } from "@/features/customers/csv";
import {
  customerNotesSchema,
  parseCustomerListParams,
} from "@/features/customers/schemas";
import { startOfMonthColombo } from "@/lib/colombo-time";

describe("parseCustomerListParams", () => {
  it("defaults to top spend on page 1 and drops bad values", () => {
    expect(parseCustomerListParams({})).toEqual({ sort: "spend", page: 1 });
    expect(
      parseCustomerListParams({ sort: "nope", page: "-3", tag: " VIP " }),
    ).toEqual({ sort: "spend", page: 1, tag: "vip" });
  });
});

describe("customersHref", () => {
  const params = parseCustomerListParams({});

  it("leaves defaults out of the URL and resets the page", () => {
    expect(customersHref(params)).toBe("/admin/customers");
    expect(
      customersHref({ ...params, page: 3 }, { sort: "orders", tag: "vip" }),
    ).toBe("/admin/customers?sort=orders&tag=vip");
    expect(customersHref(params, { page: 2 })).toBe("/admin/customers?page=2");
  });
});

describe("customerNotesSchema", () => {
  it("trims notes and lowercases, tidies and dedupes tags", () => {
    expect(
      customerNotesSchema.parse({
        notes: "  Likes oud ",
        tags: ["VIP", " vip ", "Gift   Buyer"],
      }),
    ).toEqual({ notes: "Likes oud", tags: ["vip", "gift buyer"] });
  });

  it("rejects long notes, long tags and too many tags", () => {
    for (const bad of [
      { notes: "x".repeat(1001), tags: [] },
      { notes: "", tags: ["x".repeat(25)] },
      { notes: "", tags: [" "] },
      { notes: "", tags: Array.from({ length: 11 }, (_, i) => `t${i}`) },
    ]) {
      expect(customerNotesSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe("csv", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell('Perera, "Nimal"')).toBe('"Perera, ""Nimal"""');
    expect(csvCell("Line\nbreak")).toBe('"Line\nbreak"');
    expect(csvCell(null)).toBe("");
    expect(csvCell(1340)).toBe("1340");
  });

  it("keeps formula-like text as text", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("+94771234567")).toBe("'+94771234567");
    expect(csvCell("@evil")).toBe("'@evil");
    expect(csvCell(-5)).toBe("-5");
  });

  it("joins rows with CRLF", () => {
    expect(
      toCsv([
        ["a", "b"],
        [1, 2],
      ]),
    ).toBe("a,b\r\n1,2\r\n");
  });
});

describe("startOfMonthColombo", () => {
  it("is midnight on the 1st in Sri Lanka", () => {
    // 1 Dec 2026, 00:10 in Colombo is still 30 Nov in UTC.
    expect(startOfMonthColombo(new Date("2026-11-30T18:40:00Z"))).toBe(
      "2026-11-30T18:30:00.000Z",
    );
    expect(startOfMonthColombo(new Date("2026-12-15T12:00:00Z"))).toBe(
      "2026-11-30T18:30:00.000Z",
    );
  });
});
