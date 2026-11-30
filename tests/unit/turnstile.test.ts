import { describe, expect, it, vi } from "vitest";

import { verifyTurnstileToken } from "@/lib/turnstile-core";

function reply(data: unknown) {
  return vi.fn(async () => Response.json(data)) as unknown as typeof fetch;
}

const base = { secret: "s", token: "t", ip: "203.0.113.7", action: "checkout" };

describe("verifyTurnstileToken", () => {
  it("accepts a successful token for the same action", async () => {
    const fetchImpl = reply({ success: true, action: "checkout" });
    expect(await verifyTurnstileToken({ ...base, fetchImpl })).toBe(true);

    const [, init] = vi.mocked(fetchImpl).mock.calls[0]!;
    const body = init!.body as URLSearchParams;
    expect(body.get("response")).toBe("t");
    expect(body.get("remoteip")).toBe("203.0.113.7");
  });

  it("rejects a token made for another action", async () => {
    const fetchImpl = reply({ success: true, action: "track" });
    expect(await verifyTurnstileToken({ ...base, fetchImpl })).toBe(false);
  });

  it("accepts Cloudflare test-key results, which carry no action", async () => {
    const fetchImpl = reply({
      success: true,
      metadata: { result_with_testing_key: true },
    });
    expect(await verifyTurnstileToken({ ...base, fetchImpl })).toBe(true);
  });

  it("rejects failed and missing tokens", async () => {
    const fetchImpl = reply({
      success: false,
      "error-codes": ["timeout-or-duplicate"],
    });
    expect(await verifyTurnstileToken({ ...base, fetchImpl })).toBe(false);
    expect(
      await verifyTurnstileToken({ ...base, token: undefined, fetchImpl }),
    ).toBe(false);
  });

  it("omits remoteip when the IP is unknown", async () => {
    const fetchImpl = reply({ success: true, action: "checkout" });
    await verifyTurnstileToken({ ...base, ip: "unknown", fetchImpl });
    const [, init] = vi.mocked(fetchImpl).mock.calls[0]!;
    expect((init!.body as URLSearchParams).has("remoteip")).toBe(false);
  });

  it("lets the order through when Cloudflare is unreachable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    expect(await verifyTurnstileToken({ ...base, fetchImpl })).toBe(true);
  });
});
