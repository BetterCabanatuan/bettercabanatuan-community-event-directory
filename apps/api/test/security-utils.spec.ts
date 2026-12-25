import { getClientIp } from "../src/common/client-ip";
import { timingSafeEqualString } from "../src/common/timing-safe";
import type { Request } from "express";

function fakeRequest(headers: Record<string, string>, remoteAddress = "127.0.0.1") {
  return {
    headers,
    ip: remoteAddress,
    socket: { remoteAddress },
  } as unknown as Request;
}

describe("security utilities", () => {
  const originalCloudflare = process.env.TRUST_CLOUDFLARE;
  const originalHops = process.env.TRUST_PROXY_HOPS;

  afterEach(() => {
    if (originalCloudflare === undefined) delete process.env.TRUST_CLOUDFLARE;
    else process.env.TRUST_CLOUDFLARE = originalCloudflare;
    if (originalHops === undefined) delete process.env.TRUST_PROXY_HOPS;
    else process.env.TRUST_PROXY_HOPS = originalHops;
  });

  it("compares secrets without leaking length through early returns", () => {
    expect(timingSafeEqualString("same-secret", "same-secret")).toBe(true);
    expect(timingSafeEqualString("same-secret", "other-secret")).toBe(false);
    expect(timingSafeEqualString("short", "much-longer-secret")).toBe(false);
  });

  it("ignores spoofed forwarding headers unless a trusted proxy is configured", () => {
    delete process.env.TRUST_CLOUDFLARE;
    delete process.env.TRUST_PROXY_HOPS;

    expect(
      getClientIp(
        fakeRequest({
          "cf-connecting-ip": "198.51.100.8",
          "x-forwarded-for": "203.0.113.1, 10.0.0.2",
          "x-real-ip": "203.0.113.9",
        })
      )
    ).toBe("127.0.0.1");
  });

  it("uses CF-Connecting-IP only when TRUST_CLOUDFLARE is enabled", () => {
    process.env.TRUST_CLOUDFLARE = "true";
    delete process.env.TRUST_PROXY_HOPS;

    expect(
      getClientIp(
        fakeRequest({
          "cf-connecting-ip": "198.51.100.8",
          "x-forwarded-for": "203.0.113.1, 10.0.0.2",
        })
      )
    ).toBe("198.51.100.8");
  });

  it("uses the first X-Forwarded-For hop only when TRUST_PROXY_HOPS is set", () => {
    delete process.env.TRUST_CLOUDFLARE;
    process.env.TRUST_PROXY_HOPS = "1";

    expect(
      getClientIp(fakeRequest({ "x-forwarded-for": "203.0.113.9, 10.0.0.2" }))
    ).toBe("203.0.113.9");
  });
});
