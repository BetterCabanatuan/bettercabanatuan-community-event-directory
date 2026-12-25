export function isCloudflareTrustEnabled(): boolean {
  return process.env.TRUST_CLOUDFLARE === "true";
}

export function trustProxyHops(): number {
  const raw = process.env.TRUST_PROXY_HOPS?.trim();
  if (!raw) return 0;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
}

export function isTrustProxyEnabled(): boolean {
  return isCloudflareTrustEnabled() || trustProxyHops() > 0;
}
