import "server-only";

import { featuresConfig } from "@/config";
import { env } from "@/lib/env";

import { TURNSTILE_ACTIONS, verifyTurnstileToken } from "./turnstile-core";

let warnedUnset = false;

/**
 * Verifies a Turnstile token (spec §15). Skipped while `featuresConfig.turnstile`
 * is off, and without `TURNSTILE_SECRET_KEY` (local dev needs no Cloudflare keys).
 */
export async function verifyTurnstile(
  token: string | undefined,
  ip: string,
  action: keyof typeof TURNSTILE_ACTIONS,
): Promise<boolean> {
  if (!featuresConfig.turnstile) return true;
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
