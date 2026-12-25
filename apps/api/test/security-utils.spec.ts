import { getClientIp } from "../src/common/client-ip";
import { timingSafeEqualString } from "../src/common/timing-safe";
import type { Request } from "express";

describe("security utilities", () => {
  it("compares secrets without leaking length through early returns", () => {
    expect(timingSafeEqualString("same-secret", "same-secret")).toBe(true);
    expect(timingSafeEqualString("same-secret", "other-secret")).toBe(false);
    expect(timingSafeEqualString("short", "much-longer-secret")).toBe(false);
  });

  it("prefers CF-Connecting-IP, then the first X-Forwarded-For hop", () => {
    const req = {
      headers: {
        "cf-connecting-ip": "198.51.100.8",
        "x-forwarded-for": "203.0.113.1, 10.0.0.2",
      },
      ip: "127.0.0.1",
      socket: { remoteAddress: "127.0.0.1" },
    } as unknown as Request;

    expect(getClientIp(req)).toBe("198.51.100.8");

    const forwardedOnly = {
      headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.2" },
      ip: "127.0.0.1",
      socket: { remoteAddress: "127.0.0.1" },
    } as unknown as Request;
    expect(getClientIp(forwardedOnly)).toBe("203.0.113.9");
  });
});
