import { describe, expect, it } from "vitest";

import {
  signDocumentToken,
  verifyDocumentToken,
} from "@/lib/invoice-token-core";
import { orderNumber } from "@/lib/order-code";
import { maskLkPhone } from "@/lib/phone";

const secret = "s".repeat(32);
const orderId = "0b6f2a4e-8c1d-4f3a-9e2b-7d5c1a0f9e11";
const now = Date.UTC(2026, 11, 1);
const in14Days = now + 14 * 24 * 60 * 60 * 1000;

describe("document tokens", () => {
  it("verifies a token it signed", () => {
    const token = signDocumentToken(orderId, "invoice", in14Days, secret);
    expect(verifyDocumentToken(token, secret, now)).toEqual({
      ok: true,
      orderId,
      kind: "invoice",
      expiresAt: in14Days,
    });
  });

  it("reports an expired token with its order, so it can be renewed", () => {
    const token = signDocumentToken(orderId, "receipt", in14Days, secret);
    expect(verifyDocumentToken(token, secret, in14Days)).toEqual({
      ok: false,
      reason: "expired",
      orderId,
      kind: "receipt",
    });
  });

  it("rejects a changed payload or signature", () => {
    const token = signDocumentToken(orderId, "invoice", in14Days, secret);
    const [body, signature] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ o: orderId, k: "receipt", e: in14Days / 1000 }),
    ).toString("base64url");

    for (const bad of [
      `${forged}.${signature}`,
      `${body}.${signature!.slice(0, -2)}xx`,
      `${body}.${signature}.extra`,
      body!,
      "",
    ]) {
      expect(verifyDocumentToken(bad, secret, now)).toEqual({
        ok: false,
        reason: "invalid",
      });
    }
  });

  it("rejects a token signed with another secret", () => {
    const token = signDocumentToken(
      orderId,
      "invoice",
      in14Days,
      "x".repeat(32),
    );
    expect(verifyDocumentToken(token, secret, now).ok).toBe(false);
  });
});

describe("document helpers", () => {
  it("takes the number from the order code", () => {
    expect(orderNumber("AYD-10482")).toBe("10482");
  });

  it("masks the phone on documents", () => {
    expect(maskLkPhone("+94776756287")).toBe("+94 77 *** 6287");
    expect(maskLkPhone("nonsense")).toBe("");
  });
});
