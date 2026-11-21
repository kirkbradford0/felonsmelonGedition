/**
 * Minimal in-memory rolling-window rate limiter (per server instance).
 * Shared by API routes; test hooks are here, NOT in route files (Next.js
 * only allows HTTP handler exports in route files).
 */

export type RateLimitOptions = {
  maxPerWindow: number;
  windowMs: number;
};

type Bucket = { windowStart: number; count: number };

export class RollingRateLimiter {
  private buckets = new Map<string, Bucket>();

  constructor(private readonly options: RateLimitOptions) {}

  take(key: string, now = Date.now()) {
    let bucket = this.buckets.get(key);
    if (!bucket || now - bucket.windowStart > this.options.windowMs) {
      bucket = { windowStart: now, count: 0 };
      this.buckets.set(key, bucket);
    }
    if (bucket.count >= this.options.maxPerWindow) {
      return { allowed: false as const, remaining: 0, resetAt: bucket.windowStart + this.options.windowMs };
    }
    bucket.count += 1;
    this.buckets.set(key, bucket);
    return {
      allowed: true as const,
      remaining: this.options.maxPerWindow - bucket.count,
      resetAt: bucket.windowStart + this.options.windowMs,
    };
  }

  reset() {
    this.buckets.clear();
  }
}