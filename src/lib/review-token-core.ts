import { createHmac, timingSafeEqual } from "node:crypto";

// Signed permission to review one product of one delivered order. Track
// Order hands one out per item after checking Order ID + phone, so the
// review form never sends the phone again. The "review:" prefix keeps these
// signatures apart from invoice links signed with the same secret.

type Payload = { o: string; p: string; e: number };

export type VerifiedReviewToken =
  { ok: true; orderId: string; productId: string } | { ok: false };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sign(body: string, secret: string) {
  return createHmac("sha256", secret)
    .update(`review:${body}`)
    .digest("base64url");
}

export function signReviewToken(
  orderId: string,
  productId: string,
  expiresAt: number,
  secret: string,
): string {
  const payload: Payload = {
    o: orderId,
    p: productId,
    e: Math.floor(expiresAt / 1000),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

export function verifyReviewToken(
  token: string,
  secret: string,
  now = Date.now(),
): VerifiedReviewToken {
  const invalid = { ok: false } as const;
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
    typeof payload.p !== "string" ||
    !UUID.test(payload.p) ||
    !Number.isInteger(payload.e) ||
    now >= payload.e * 1000
  ) {
    return invalid;
  }
  return { ok: true, orderId: payload.o, productId: payload.p };
}
