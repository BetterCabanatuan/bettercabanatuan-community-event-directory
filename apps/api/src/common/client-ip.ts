import type { Request } from "express";
import { isCloudflareTrustEnabled, isTrustProxyEnabled } from "./trust-proxy";

function headerValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0]?.trim() || undefined;
  const trimmed = value?.trim();
  return trimmed || undefined;
}

export function normalizeIp(value: string | undefined): string | undefined {
  if (!value) return undefined;
  return value.startsWith("::ffff:") ? value.slice(7) : value;
}

export function getClientIp(req: Request): string {
  if (isCloudflareTrustEnabled()) {
    const cfConnectingIp = headerValue(req.headers["cf-connecting-ip"]);
    if (cfConnectingIp) return cfConnectingIp;
  }

  if (isTrustProxyEnabled()) {
    const forwarded = headerValue(req.headers["x-forwarded-for"]);
    if (forwarded) {
      const firstHop = forwarded.split(",")[0]?.trim();
      if (firstHop) return firstHop;
    }

    const realIp = headerValue(req.headers["x-real-ip"]);
    if (realIp) return realIp;
  }

  return (
    normalizeIp(req.socket.remoteAddress) ||
    normalizeIp(req.ip) ||
    "unknown"
  );
}
