import { createHmac, timingSafeEqual } from "node:crypto";

// Signed link to review a whole delivered order: staff send it on WhatsApp
// ("Ask for review" on the admin order page), so the page needs no phone
// number. The "review-link:" prefix keeps these signatures apart from invoice
// links and Track Order's per-product review tokens, signed with the same
// secret.

type Payload = { o: string; e: number };

export type VerifiedReviewLink = { ok: true; orderId: string } | { ok: false };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sign(body: string, secret: string) {
  return createHmac("sha256", secret)
    .update(`review-link:${body}`)
    .digest("base64url");
}

export function signReviewLinkToken(
  orderId: string,
  expiresAt: number,
  secret: string,
): string {
  const payload: Payload = { o: orderId, e: Math.floor(expiresAt / 1000) };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

export function verifyReviewLinkToken(
  token: string,
  secret: string,
  now = Date.now(),
): VerifiedReviewLink {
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
    !Number.isInteger(payload.e) ||
    now >= payload.e * 1000
  ) {
    return invalid;
  }
  return { ok: true, orderId: payload.o };
}
