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
} as const satisfies Record<string, { limit: number; windowSec: number }>;

export type RateLimitPolicy = keyof typeof POLICIES;

type Limiter = {
  limit: (key: string) => Promise<RateLimitResult>;
  remaining: (key: string) => Promise<number>;
  reset: (key: string) => Promise<void>;
};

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
    return {
      limit: async (key) => {
        try {
          const { success, reset } = await ratelimit.limit(key);
          return { ok: success, reset };
        } catch {
          console.error("Rate limit check failed", policy);
          return { ok: true, reset: Date.now() };
        }
      },
      remaining: async (key) => {
        try {
          return (await ratelimit.getRemaining(key)).remaining;
        } catch {
          console.error("Rate limit check failed", policy);
          return limit;
        }
      },
      reset: async (key) => {
        await ratelimit.resetUsedTokens(key).catch(() => {});
      },
    };
  }

  if (process.env.NODE_ENV === "production" && !warnedMemory) {
    warnedMemory = true;
    console.warn("Rate limiting is in memory only: set the Upstash variables");
  }
  const memory = createMemoryLimiter(limit, windowSec * 1000);
  return {
    limit: async (key) => memory.limit(key),
    remaining: async (key) => memory.remaining(key),
    reset: async (key) => memory.reset(key),
  };
}

function limiterFor(policy: RateLimitPolicy): Limiter {
  let limiter = limiters.get(policy);
  if (!limiter) {
    limiter = buildLimiter(policy);
    limiters.set(policy, limiter);
  }
  return limiter;
}

/** Counts one attempt for `identifier` (e.g. an IP) under `policy`. Never log the identifier. */
export async function rateLimit(
  policy: RateLimitPolicy,
  identifier: string,
): Promise<RateLimitResult> {
  return limiterFor(policy).limit(identifier);
}

/** How much of `policy` the identifier has used, without counting an attempt. */
export async function rateLimitUsage(
  policy: RateLimitPolicy,
  identifier: string,
): Promise<{ used: number; remaining: number }> {
  const remaining = await limiterFor(policy).remaining(identifier);
  return { used: POLICIES[policy].limit - remaining, remaining };
}

/** Clears the identifier's count under `policy`. */
export async function resetRateLimit(
  policy: RateLimitPolicy,
  identifier: string,
): Promise<void> {
  await limiterFor(policy).reset(identifier);
}
