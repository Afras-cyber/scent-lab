import { describe, expect, it } from "vitest";

import { siteConfig, whatsappConfig } from "@/config";
import {
  buildDocumentMessage,
  type DocumentMessageInput,
} from "@/lib/whatsapp/document-message";

const t = whatsappConfig.messages;

const order: DocumentMessageInput = {
  name: "Nimal",
  code: "AYD-10482",
  placedAt: "2026-12-14T09:12:00Z",
  paymentMethod: "cod",
  paymentStatus: "unpaid",
  total: 28500,
  paid: 0,
  balance: 28500,
  paymentDates: [],
  url: "/api/invoices/abc.def",
};

const lines = (text: string) => text.split("\n");

describe("buildDocumentMessage", () => {
  it("builds the invoice with the balance under the total", () => {
    const text = buildDocumentMessage("invoice", order);
    expect(text.startsWith(`${t.invoice.brand}\n*Invoice INV-10482*\n\n`)).toBe(
      true,
    );
    expect(text).toContain("Hello Nimal,");
    expect(text).toContain("*Payment:* Cash on Delivery");
    expect(text).toContain("*Balance due:* Rs 28,500");
    expect(text).toContain(`${siteConfig.url}/api/invoices/abc.def`);
    expect(text).toContain(`${siteConfig.url}/track-order?code=AYD-10482`);
    expect(text).toContain("works for 14 days");
  });

  it("puts the line right above the total", () => {
    const l = lines(buildDocumentMessage("invoice", order));
    const total = l.findIndex((x) => x.startsWith("*Total:*"));
    expect(l[total - 1]).toBe(t.invoice.divider);
  });

  it("says paid in full or shows what is left", () => {
    expect(
      buildDocumentMessage("invoice", {
        ...order,
        paymentStatus: "paid",
        paid: 28500,
        balance: 0,
      }),
    ).toContain(t.invoice.paidInFull);
    const partly = buildDocumentMessage("invoice", {
      ...order,
      paid: 10000,
      balance: 18500,
    });
    expect(partly).toContain("*Paid so far:* Rs 10,000");
    expect(partly).toContain("*Balance due:* Rs 18,500");
  });

  it("builds the receipt with the last payment date and total paid", () => {
    const text = buildDocumentMessage("receipt", {
      ...order,
      paymentMethod: "bank_transfer",
      paymentStatus: "paid",
      paid: 28500,
      balance: 0,
      paymentDates: ["2026-12-14T10:00:00Z", "2026-12-15T06:30:00Z"],
      url: "/api/invoices/xyz",
    });
    expect(text).toContain("*Receipt RCT-10482*");
    expect(text).toContain("*Paid on:* Dec 15, 2026");
    expect(text).toContain("*Total paid:* Rs 28,500");
    const l = lines(text);
    expect(l[l.findIndex((x) => x.startsWith("*Total paid:*")) - 1]).toBe(
      t.receipt.divider,
    );
  });
});
