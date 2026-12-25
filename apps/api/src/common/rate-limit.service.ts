import { HttpException, HttpStatus, Injectable } from "@nestjs/common";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  key: string;
  limit: number;
  windowMs: number;
}

@Injectable()
export class RateLimitService {
  private readonly buckets = new Map<string, RateLimitBucket>();

  consume(options: RateLimitOptions): void {
    if (process.env.RATE_LIMIT_DISABLED === "true") return;

    this.pruneExpired();

    const now = Date.now();
    const existing = this.buckets.get(options.key);

    if (!existing || existing.resetAt <= now) {
      this.buckets.set(options.key, {
        count: 1,
        resetAt: now + options.windowMs,
      });
      return;
    }

    existing.count += 1;
    if (existing.count > options.limit) {
      const retryAfter = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: "Too many requests. Please wait and try again.",
          retryAfter,
        },
        HttpStatus.TOO_MANY_REQUESTS
      );
    }
  }

  reset(): void {
    this.buckets.clear();
  }

  private pruneExpired(): void {
    const now = Date.now();
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) this.buckets.delete(key);
    }
  }
}

export function readPositiveInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
