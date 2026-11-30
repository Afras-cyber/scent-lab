import { NextResponse, type NextRequest } from "next/server";

import { findTrackedOrder } from "@/features/track/queries";
import {
  trackRequestSchema,
  type TrackResponse,
} from "@/features/track/schemas";
import { normalizeOrderCode } from "@/lib/order-code";
import { normalizeLkPhone } from "@/lib/phone";
import {
  getClientIp,
  rateLimit,
  rateLimitUsage,
  resetRateLimit,
} from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";

function reply(body: TrackResponse, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

/**
 * Track Order lookup (spec §12): Order ID + phone in the body (POST, so the
 * phone stays out of URLs and logs). Every request is rate limited per IP;
 * after a lookup that found nothing, the next ones need a Turnstile token
 * until one succeeds, and too many misses block the IP for a while. One
 * generic "not found" whichever field was wrong.
 */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  if (!(await rateLimit("track", ip)).ok) {
    return reply({ ok: false, error: "RATE_LIMITED" }, 429);
  }

  const parsed = trackRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  const code = parsed.success ? normalizeOrderCode(parsed.data.code) : null;
  const phone = parsed.success ? normalizeLkPhone(parsed.data.phone) : null;
  if (!parsed.success || !code || !phone) {
    return reply({ ok: false, error: "INVALID_INPUT" }, 400);
  }

  const misses = await rateLimitUsage("trackFailed", ip);
  if (misses.remaining <= 0) {
    return reply({ ok: false, error: "RATE_LIMITED" }, 429);
  }
  const challenged = misses.used > 0;
  if (
    challenged &&
    !(await verifyTurnstile(parsed.data.turnstileToken, ip, "track"))
  ) {
    return reply(
      { ok: false, error: "CHALLENGE_REQUIRED", challenge: true },
      403,
    );
  }

  let order;
  try {
    order = await findTrackedOrder(code, phone);
  } catch (error) {
    console.error((error as Error).message);
    return reply({ ok: false, error: "SERVER_ERROR" }, 500);
  }

  if (!order) {
    await rateLimit("trackFailed", ip);
    return reply({ ok: false, error: "NOT_FOUND", challenge: true }, 404);
  }
  // A real customer got in; their status refreshes must not need a token.
  if (challenged) await resetRateLimit("trackFailed", ip);
  return reply({ ok: true, order });
}
