// Pure helpers for `rate-limit.ts`, kept apart so unit tests need no env.

export type RateLimitResult = {
  ok: boolean;
  /** When the current window ends (ms since epoch). */
  reset: number;
};

/**
 * Fixed-window limiter in process memory. Used when Upstash isn't configured
 * (local dev). On serverless each instance keeps its own counts, so it is a
 * fallback only, not real protection.
 */
export function createMemoryLimiter(
  limit: number,
  windowMs: number,
  now: () => number = Date.now,
) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  function current(key: string) {
    const t = now();
    for (const [k, entry] of hits) {
      if (entry.resetAt <= t) hits.delete(k);
    }
    return hits.get(key);
  }

  return {
    /** Counts one hit for `key`. */
    limit(key: string): RateLimitResult {
      const entry = current(key) ?? { count: 0, resetAt: now() + windowMs };
      entry.count += 1;
      hits.set(key, entry);
      return { ok: entry.count <= limit, reset: entry.resetAt };
    },
    /** Hits left in the current window, without counting one. */
    remaining(key: string): number {
      return Math.max(0, limit - (current(key)?.count ?? 0));
    },
    reset(key: string) {
      hits.delete(key);
    },
  };
}

/** The caller's IP. Vercel sets both headers; behind no proxy there is none. */
export function getClientIp(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}
