import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

import { assertConfigReady } from "./src/config/check";
import { featuresConfig } from "./src/config/features.config";
import { formatEnvIssues, parseServerEnv } from "./src/lib/env-schema";

// Images that are not in public/ live in the public `products` (products,
// collections) and `banners` buckets (see resolveImagePath in src/lib/images.ts).
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Local Supabase serves from 127.0.0.1, which the image optimizer refuses
// (SSRF guard). Allow it only when the project itself is local.
const localSupabase = supabaseUrl
  ? ["localhost", "127.0.0.1"].includes(new URL(supabaseUrl).hostname)
  : false;

// Security headers (spec §15). The CSP has no nonces: Cache Components serve
// a prerendered shell that a per-request nonce can't reach (see the Next CSP
// guide), so inline scripts (theme, JSON-LD, Next's own) need 'unsafe-inline'.
const isDev = process.env.NODE_ENV === "development";
const supabaseOrigin = supabaseUrl ? new URL(supabaseUrl).origin : "";
const turnstile = featuresConfig.turnstile
  ? "https://challenges.cloudflare.com"
  : "";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval'" : ""} ${turnstile}`,
  "style-src 'self' 'unsafe-inline'",
  // blob: previews admin uploads before they are saved.
  `img-src 'self' data: blob: ${supabaseOrigin}`,
  "font-src 'self'",
  // Review voice notes from the public reviews bucket.
  `media-src 'self' ${supabaseOrigin}`,
  `connect-src 'self' ${supabaseOrigin}`,
  // The admin payment slip dialog shows PDFs in a same-site iframe.
  `frame-src 'self' ${turnstile}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
]
  .map((directive) => directive.replace(/\s+/g, " ").trim())
  .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  ...(isDev
    ? []
    : [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains",
        },
      ]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The slip is shown inside the order page's dialog, so this one route
      // may be framed by the site itself. Its own CSP stays minimal because a
      // page CSP (object-src 'none') would stop the browser's PDF viewer.
      {
        source: "/admin/orders/:code/payment-slip",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  experimental: {
    agentFeedback: true,
    // Photo uploads (admin): the buckets take up to 5 MB, plus room for the
    // multipart overhead.
    serverActions: { bodySizeLimit: "6mb" },
  },
  images: {
    dangerouslyAllowLocalIP: localSupabase,
    remotePatterns: supabaseUrl
      ? ["products", "banners", "reviews"].map(
          (bucket) =>
            new URL(
              `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/**`,
            ),
        )
      : [],
  },
  // The invoice PDF reads the logo from public/ at runtime, which Vercel
  // doesn't bundle with functions unless asked.
  outputFileTracingIncludes: {
    "/api/invoices/[token]": ["./public/images/web/logo/ayad-logo-dark.png"],
  },
  // Dev logs print Server Function arguments, which for checkout include the
  // customer's phone and address. Never log those (CLAUDE.md conventions).
  logging: { serverFunctions: false },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default function config(phase: string): NextConfig {
  // `next typegen` also loads the config in the build phase, so check the CLI
  // command too.
  if (phase === PHASE_PRODUCTION_BUILD && process.argv.includes("build")) {
    // Fail the build on missing secrets or leftover config placeholders.
    if (process.env.SKIP_ENV_VALIDATION !== "true") {
      const env = parseServerEnv(process.env);
      if (!env.success) {
        throw new Error(
          `Invalid environment variables:\n${formatEnvIssues(env.error)}`,
        );
      }
    }
    assertConfigReady({
      strict: process.env.ALLOW_CONFIG_PLACEHOLDERS !== "true",
    });
  }
  return nextConfig;
}
