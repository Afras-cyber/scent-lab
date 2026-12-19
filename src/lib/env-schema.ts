import { z } from "zod";

// Shared by `env.ts` (server), `public-env.ts` (browser) and next.config.ts
// (build-time check). Variables marked "later" are optional until the phase
// that uses them; make them required when that feature ships.

const secret = z.string().min(32, "Use at least 32 random characters");

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  // later: Phase 2 (checkout)
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1).optional(),
  // Web Push for new-order alerts (src/features/push/). Optional: push is
  // off until both VAPID keys are set. Generate with:
  // npx web-push generate-vapid-keys
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().min(1).optional(),
});

export const serverEnvSchema = publicEnvSchema.extend({
  // Bypasses RLS. Server only, never NEXT_PUBLIC.
  SUPABASE_SECRET_KEY: z.string().min(1),

  // Admin auth (NextAuth). Generate with: npx auth secret
  AUTH_SECRET: secret,
  AUTH_URL: z.url().optional(),

  // later: Phase 2 (abuse protection)
  TURNSTILE_SECRET_KEY: z.string().min(1).optional(),

  // Signs the invoice/receipt PDF links (src/lib/invoice-token.ts).
  INVOICE_LINK_SECRET: secret,

  // Signs Web Push messages; pairs with NEXT_PUBLIC_VAPID_PUBLIC_KEY.
  VAPID_PRIVATE_KEY: z.string().min(1).optional(),

  // later: Phase 1 (on-demand revalidation)
  REVALIDATE_SECRET: secret.optional(),
  // Comma list of hosts that show only the coming soon page (src/proxy.ts).
  COMING_SOON_HOSTS: z.string().optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Treats `KEY=` (empty) as unset, so optional variables can stay blank in .env files. */
function dropEmpty(source: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(source).filter(([, v]) => v !== ""));
}

export function parseServerEnv(source: Record<string, string | undefined>) {
  return serverEnvSchema.safeParse(dropEmpty(source));
}

export function parsePublicEnv(source: Record<string, string | undefined>) {
  return publicEnvSchema.safeParse(dropEmpty(source));
}

export function formatEnvIssues(error: z.ZodError): string {
  return error.issues
    .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
    .join("\n");
}
