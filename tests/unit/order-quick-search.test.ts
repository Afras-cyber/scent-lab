import { describe, expect, it } from "vitest";

import { parseOrderQuery } from "@/features/orders/quick-search";
import { formatLkPhone } from "@/lib/phone";

describe("parseOrderQuery", () => {
  it("matches short digits against the order number only", () => {
    expect(parseOrderQuery("1")).toEqual({ codeDigits: "1" });
    expect(parseOrderQuery("10")).toEqual({ codeDigits: "10" });
  });

  it("matches longer digits against the number and the phone", () => {
    expect(parseOrderQuery("104")).toEqual({
      codeDigits: "104",
      phoneDigits: "104",
    });
    expect(parseOrderQuery("077 463")).toEqual({
      codeDigits: "077463",
      phoneDigits: "77463",
    });
    expect(parseOrderQuery("+94 77 123 4567")).toEqual({
      phoneDigits: "771234567",
    });
  });

  it("reads a loose order code as the number only", () => {
    expect(parseOrderQuery("ayd 104")).toEqual({ codeDigits: "104" });
    expect(parseOrderQuery("AYD-10482")).toEqual({ codeDigits: "10482" });
  });

  it("matches words against the name", () => {
    expect(parseOrderQuery(" Nimali ")).toEqual({ name: "Nimali" });
    expect(parseOrderQuery("ayd x")).toEqual({ name: "ayd x" });
  });

  it("finds nothing in blanks and punctuation", () => {
    expect(parseOrderQuery("  ")).toEqual({});
    expect(parseOrderQuery("%,")).toEqual({});
  });
});

describe("formatLkPhone", () => {
  it("writes E.164 numbers the local way", () => {
    expect(formatLkPhone("+94771234567")).toBe("077 123 4567");
  });

  it("leaves anything else as it is", () => {
    expect(formatLkPhone("12345")).toBe("12345");
  });
});
