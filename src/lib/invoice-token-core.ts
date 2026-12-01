import { createHmac, timingSafeEqual } from "node:crypto";

// Signed, expiring links to invoice and receipt PDFs. The token carries the
// order id, the document kind and the expiry, signed with HMAC-SHA256: no
// database row per link, and nothing to clean up when it expires.

export const DOCUMENT_KINDS = ["invoice", "receipt"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

type Payload = { o: string; k: DocumentKind; e: number };

export type VerifiedToken =
  | { ok: true; orderId: string; kind: DocumentKind; expiresAt: number }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "expired"; orderId: string; kind: DocumentKind };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sign(body: string, secret: string) {
  return createHmac("sha256", secret).update(body).digest("base64url");
}

/** A token for `kind` of `orderId`, valid until `expiresAt` (ms since epoch). */
export function signDocumentToken(
  orderId: string,
  kind: DocumentKind,
  expiresAt: number,
  secret: string,
): string {
  const payload: Payload = {
    o: orderId,
    k: kind,
    e: Math.floor(expiresAt / 1000),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

/**
 * Checks the signature first, then the expiry. An expired token still names
 * its order, so the caller can send the customer to Track Order for a new one.
 */
export function verifyDocumentToken(
  token: string,
  secret: string,
  now = Date.now(),
): VerifiedToken {
  const invalid = { ok: false, reason: "invalid" } as const;
  if (token.length > 512) return invalid;
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra !== undefined) return invalid;

  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return invalid;
  }

  let payload: Payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return invalid;
  }
  if (
    typeof payload?.o !== "string" ||
    !UUID.test(payload.o) ||
    !DOCUMENT_KINDS.includes(payload.k) ||
    !Number.isInteger(payload.e)
  ) {
    return invalid;
  }

  const expiresAt = payload.e * 1000;
  if (now >= expiresAt) {
    return {
      ok: false,
      reason: "expired",
      orderId: payload.o,
      kind: payload.k,
    };
  }
  return { ok: true, orderId: payload.o, kind: payload.k, expiresAt };
}
