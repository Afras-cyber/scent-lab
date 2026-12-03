import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

import { assertConfigReady } from "./src/config/check";
import { formatEnvIssues, parseServerEnv } from "./src/lib/env-schema";

// Images that are not in public/ live in the public `products` (products,
// collections) and `banners` buckets (see resolveImagePath in src/lib/images.ts).
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Local Supabase serves from 127.0.0.1, which the image optimizer refuses
// (SSRF guard). Allow it only when the project itself is local.
const localSupabase = supabaseUrl
  ? ["localhost", "127.0.0.1"].includes(new URL(supabaseUrl).hostname)
  : false;

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    // Photo uploads (admin): the buckets take up to 5 MB, plus room for the
    // multipart overhead.
    serverActions: { bodySizeLimit: "6mb" },
  },
  images: {
    dangerouslyAllowLocalIP: localSupabase,
    remotePatterns: supabaseUrl
      ? ["products", "banners"].map(
          (bucket) =>
            new URL(
              `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/**`,
            ),
        )
      : [],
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
