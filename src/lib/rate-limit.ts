import "server-only";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { env } from "@/lib/env";

import { createMemoryLimiter, type RateLimitResult } from "./rate-limit-core";

export { getClientIp } from "./rate-limit-core";

// Rate limits (spec §15). Upstash Redis when configured, otherwise an
// in-memory fallback so local dev needs no account. Limits are generous:
// Sri Lankan mobile carriers put many customers behind one IP (CGNAT).
const POLICIES = {
  checkout: { limit: 10, windowSec: 10 * 60 },
} as const satisfies Record<string, { limit: number; windowSec: number }>;

export type RateLimitPolicy = keyof typeof POLICIES;

type Limiter = (key: string) => Promise<RateLimitResult>;

const limiters = new Map<RateLimitPolicy, Limiter>();
let warnedMemory = false;

function buildLimiter(policy: RateLimitPolicy): Limiter {
  const { limit, windowSec } = POLICIES[policy];

  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    const ratelimit = new Ratelimit({
      redis: new Redis({
        url: env.UPSTASH_REDIS_REST_URL,
        token: env.UPSTASH_REDIS_REST_TOKEN,
      }),
      limiter: Ratelimit.slidingWindow(limit, `${windowSec} s`),
      prefix: `ayad:rl:${policy}`,
      // If Redis is slow or down, let the request through: checkout matters more.
      timeout: 1000,
      analytics: false,
    });
    return async (key) => {
      const { success, reset } = await ratelimit.limit(key);
      return { ok: success, reset };
    };
  }

  if (process.env.NODE_ENV === "production" && !warnedMemory) {
    warnedMemory = true;
    console.warn("Rate limiting is in memory only: set the Upstash variables");
  }
  const memory = createMemoryLimiter(limit, windowSec * 1000);
  return async (key) => memory(key);
}

/** Counts one attempt for `identifier` (e.g. an IP) under `policy`. Never log the identifier. */
export async function rateLimit(
  policy: RateLimitPolicy,
  identifier: string,
): Promise<RateLimitResult> {
  let limiter = limiters.get(policy);
  if (!limiter) {
    limiter = buildLimiter(policy);
    limiters.set(policy, limiter);
  }
  return limiter(identifier);
}
