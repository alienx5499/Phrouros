interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();
const SWEEP_THRESHOLD = 1000;

function sweepExpired(cutoff: number): void {
  for (const [k, b] of buckets) {
    if (b.timestamps.every((t) => t <= cutoff)) {
      buckets.delete(k);
    }
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000,
  nowMs = Date.now(),
): RateLimitResult {
  const cutoff = nowMs - windowMs;
  if (buckets.size >= SWEEP_THRESHOLD) {
    sweepExpired(cutoff);
  }
  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - nowMs) / 1000),
    );
    buckets.set(key, bucket);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  bucket.timestamps.push(nowMs);
  buckets.set(key, bucket);
  return {
    allowed: true,
    remaining: Math.max(0, limit - bucket.timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimits(): void {
  buckets.clear();
}
