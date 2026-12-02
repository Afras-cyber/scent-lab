import { describe, expect, it } from "vitest";

import { parsePublicEnv, parseServerEnv } from "@/lib/env-schema";

const base = {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
  SUPABASE_SECRET_KEY: "sb_secret_x",
  AUTH_SECRET: "a".repeat(32),
  INVOICE_LINK_SECRET: "b".repeat(32),
};

describe("env schema", () => {
  it("accepts the minimum", () => {
    expect(parseServerEnv(base).success).toBe(true);
  });

  it("requires the Supabase secret key on the server", () => {
    const rest = { ...base, SUPABASE_SECRET_KEY: undefined };
    expect(parseServerEnv(rest).success).toBe(false);
  });

  it("requires the admin auth secret", () => {
    expect(parseServerEnv({ ...base, AUTH_SECRET: undefined }).success).toBe(
      false,
    );
  });

  it("treats empty values as unset", () => {
    expect(
      parseServerEnv({
        ...base,
        REVALIDATE_SECRET: "",
        UPSTASH_REDIS_REST_URL: "",
      }).success,
    ).toBe(true);
    expect(parseServerEnv({ ...base, AUTH_SECRET: "" }).success).toBe(false);
    expect(parseServerEnv({ ...base, INVOICE_LINK_SECRET: "" }).success).toBe(
      false,
    );
  });

  it("rejects short secrets when they are set", () => {
    expect(
      parseServerEnv({ ...base, REVALIDATE_SECRET: "short" }).success,
    ).toBe(false);
  });

  it("public env ignores server secrets", () => {
    const result = parsePublicEnv(base);
    expect(result.success && "SUPABASE_SECRET_KEY" in result.data).toBe(false);
  });
});
