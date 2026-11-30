import "server-only";

import { env } from "@/lib/env";

import { TURNSTILE_ACTIONS, verifyTurnstileToken } from "./turnstile-core";

let warnedUnset = false;

/**
 * Verifies a Turnstile token (spec §15). Without `TURNSTILE_SECRET_KEY` the
 * check is skipped, so local dev works without Cloudflare keys.
 */
export async function verifyTurnstile(
  token: string | undefined,
  ip: string,
  action: keyof typeof TURNSTILE_ACTIONS,
): Promise<boolean> {
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production" && !warnedUnset) {
      warnedUnset = true;
      console.warn("Turnstile is off: set TURNSTILE_SECRET_KEY");
    }
    return true;
  }
  return verifyTurnstileToken({
    secret,
    token,
    ip,
    action: TURNSTILE_ACTIONS[action],
  });
}
