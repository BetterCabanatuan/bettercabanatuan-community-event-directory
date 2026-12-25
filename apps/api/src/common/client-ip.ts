import type { Request } from "express";

function headerValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0]?.trim() || undefined;
  const trimmed = value?.trim();
  return trimmed || undefined;
}

export function getClientIp(req: Request): string {
  const cfConnectingIp = headerValue(req.headers["cf-connecting-ip"]);
  if (cfConnectingIp) return cfConnectingIp;

  const forwarded = headerValue(req.headers["x-forwarded-for"]);
  if (forwarded) {
    const firstHop = forwarded.split(",")[0]?.trim();
    if (firstHop) return firstHop;
  }

  const realIp = headerValue(req.headers["x-real-ip"]);
  if (realIp) return realIp;

  return req.ip || req.socket.remoteAddress || "unknown";
}
