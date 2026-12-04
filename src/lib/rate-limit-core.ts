// Pure helpers for `rate-limit.ts`, kept apart so unit tests need no env.

export type RateLimitResult = {
  ok: boolean;
  /** When the current window ends (ms since epoch). */
  reset: number;
};

/** The caller's IP. Vercel sets both headers; behind no proxy there is none. */
export function getClientIp(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}
