// Cloudflare Turnstile server check, kept apart from `turnstile.ts` so unit
// tests need no env. https://developers.cloudflare.com/turnstile/get-started/server-side-validation/

/** Turnstile actions, shared with the widgets. One per protected form. */
export const TURNSTILE_ACTIONS = {
  checkout: "checkout",
  track: "track",
} as const;

const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export async function verifyTurnstileToken({
  secret,
  token,
  ip,
  action,
  fetchImpl = fetch,
}: {
  secret: string;
  token: string | undefined;
  ip: string;
  /** The widget's `action`; a token made for another form is rejected. */
  action: string;
  fetchImpl?: typeof fetch;
}): Promise<boolean> {
  if (!token) return false;

  const body = new URLSearchParams({ secret, response: token });
  if (ip !== "unknown") body.set("remoteip", ip);

  let data: {
    success?: boolean;
    action?: string;
    "error-codes"?: string[];
    metadata?: { result_with_testing_key?: boolean };
  };
  try {
    const res = await fetchImpl(SITEVERIFY_URL, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    data = await res.json();
  } catch {
    // If Cloudflare is unreachable, let the order through: the rate limit
    // still applies, and a lost order costs more than one bot attempt.
    console.error("Turnstile siteverify unreachable");
    return true;
  }

  if (data.success !== true) {
    // Only Cloudflare's codes (e.g. "timeout-or-duplicate"), never the token.
    if (
      data["error-codes"]?.some((c) => c.startsWith("invalid-input-secret"))
    ) {
      console.error("Turnstile secret key rejected", data["error-codes"]);
    }
    return false;
  }
  // Cloudflare's test keys (dev) return no action.
  if (data.metadata?.result_with_testing_key) return true;
  return data.action === action;
}
