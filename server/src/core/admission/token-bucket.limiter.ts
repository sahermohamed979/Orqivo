export interface TokenBucketOptions {
  capacity: number;
  refillPerSecond: number;
  maxKeys: number;
  ttlMs: number;
  now?: () => number;
}

interface BucketEntry {
  tokens: number;
  lastRefillMs: number;
  lastSeenMs: number;
}

export interface ConsumeResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  saturated: boolean;
}

/**
 * Bounded in-memory token bucket limiter (stack/34).
 * Enforces hard maxKeys capacity and TTL eviction to prevent unbounded memory growth.
 */
export class BoundedTokenBucketLimiter {
  private readonly buckets = new Map<string, BucketEntry>();
  private readonly capacity: number;
  private readonly refillPerSecond: number;
  private readonly maxKeys: number;
  private readonly ttlMs: number;
  private readonly now: () => number;

  constructor(options: TokenBucketOptions) {
    this.capacity = options.capacity;
    this.refillPerSecond = options.refillPerSecond;
    this.maxKeys = options.maxKeys;
    this.ttlMs = options.ttlMs;
    this.now = options.now ?? (() => Date.now());
  }

  consume(key: string, cost = 1): ConsumeResult {
    const safeCost = Math.max(1, cost);
    const currentMs = this.now();
    let entry = this.buckets.get(key);

    if (!entry) {
      if (this.buckets.size >= this.maxKeys) {
        this.evictExpired(currentMs);
      }
      if (this.buckets.size >= this.maxKeys) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: 1,
          saturated: true,
        };
      }
      entry = {
        tokens: this.capacity,
        lastRefillMs: currentMs,
        lastSeenMs: currentMs,
      };
      this.buckets.set(key, entry);
    } else {
      const elapsedSeconds = Math.max(0, (currentMs - entry.lastRefillMs) / 1000);
      entry.tokens = Math.min(
        this.capacity,
        entry.tokens + elapsedSeconds * this.refillPerSecond,
      );
      entry.lastRefillMs = currentMs;
      entry.lastSeenMs = currentMs;
    }

    if (entry.tokens < safeCost) {
      const deficit = safeCost - entry.tokens;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(deficit / this.refillPerSecond),
      );
      return {
        allowed: false,
        remaining: Math.floor(entry.tokens),
        retryAfterSeconds,
        saturated: false,
      };
    }

    entry.tokens -= safeCost;
    return {
      allowed: true,
      remaining: Math.floor(entry.tokens),
      retryAfterSeconds: 0,
      saturated: false,
    };
  }

  size(): number {
    return this.buckets.size;
  }

  private evictExpired(currentMs: number): void {
    for (const [key, entry] of this.buckets.entries()) {
      if (currentMs - entry.lastSeenMs >= this.ttlMs) {
        this.buckets.delete(key);
      }
    }
  }
}
