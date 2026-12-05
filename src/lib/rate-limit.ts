import "server-only";

import { createHash } from "node:crypto";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import type { RateLimitResult } from "./rate-limit-core";

export { getClientIp } from "./rate-limit-core";

// Rate limits (spec §15), counted in Postgres (`rate_limits`, fixed window per
// key) so every server instance shares them. Limits are generous: Sri Lankan
// mobile carriers put many customers behind one IP (CGNAT).
const POLICIES = {
  checkout: { limit: 10, windowSec: 10 * 60 },
  // Every Track Order request, including the 30-second status refresh.
  track: { limit: 40, windowSec: 10 * 60 },
  // Lookups that found nothing (guessing codes or phones).
  trackFailed: { limit: 5, windowSec: 10 * 60 },
  // Invoice/receipt PDF downloads (each one renders a PDF).
  documents: { limit: 30, windowSec: 10 * 60 },
  // Review submissions from Track Order (each needs a delivered order).
  review: { limit: 10, windowSec: 60 * 60 },
  // Admin sign-in attempts. Each account also locks after 5 failures.
  adminLogin: { limit: 10, windowSec: 15 * 60 },
  // Changing your own password, per account (each try checks the current one).
  passwordChange: { limit: 5, windowSec: 15 * 60 },
} as const satisfies Record<string, { limit: number; windowSec: number }>;

export type RateLimitPolicy = keyof typeof POLICIES;

// If the database is slow or down, let the request through: checkout matters more.
const TIMEOUT_MS = 1000;

/** Hashed so the table never holds raw IPs. */
function keyFor(policy: RateLimitPolicy, identifier: string): string {
  return createHash("sha256").update(`${policy}:${identifier}`).digest("hex");
}

/** Counts one attempt for `identifier` (e.g. an IP) under `policy`. Never log the identifier. */
export async function rateLimit(
  policy: RateLimitPolicy,
  identifier: string,
): Promise<RateLimitResult> {
  const { limit, windowSec } = POLICIES[policy];
  const { data, error } = await createSupabaseAdminClient()
    .rpc("rate_limit_hit", {
      p_key: keyFor(policy, identifier),
      p_limit: limit,
      p_window_sec: windowSec,
    })
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
    .single();
  if (error || !data) {
    console.error("Rate limit check failed", policy);
    return { ok: true, reset: Date.now() };
  }
  return { ok: data.ok, reset: new Date(data.reset_at).getTime() };
}

/** How much of `policy` the identifier has used, without counting an attempt. */
export async function rateLimitUsage(
  policy: RateLimitPolicy,
  identifier: string,
): Promise<{ used: number; remaining: number }> {
  const { limit } = POLICIES[policy];
  const { data, error } = await createSupabaseAdminClient()
    .rpc("rate_limit_remaining", {
      p_key: keyFor(policy, identifier),
      p_limit: limit,
    })
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
  if (error || data === null) {
    console.error("Rate limit check failed", policy);
    return { used: 0, remaining: limit };
  }
  return { used: limit - data, remaining: data };
}

/** Clears the identifier's count under `policy`. */
export async function resetRateLimit(
  policy: RateLimitPolicy,
  identifier: string,
): Promise<void> {
  const { error } = await createSupabaseAdminClient()
    .rpc("rate_limit_reset", { p_key: keyFor(policy, identifier) })
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
  if (error) console.error("Rate limit reset failed", policy);
}
