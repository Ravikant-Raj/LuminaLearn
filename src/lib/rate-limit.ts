/**
 * In-memory fixed-window rate limiter for API route handlers.
 *
 * Suitable for single-instance (serverless) deployments and for cheap abuse
 * protection. For multi-region or strict quotas, back this with Redis/KV — the
 * storage interface is intentionally small so it can be swapped.
 */

import { NextResponse } from "next/server";

export interface RateLimitConfig {
  /** Maximum requests allowed per window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
  /** Identifier used to bucket requests (user id, IP, or a combination). */
  keyPrefix?: string;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

type RateLimitStore = Map<string, RateLimitEntry>;

const store: RateLimitStore = new Map();

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

function pruneExpired(now: number): void {
  if (store.size < 5000) return;
  for (const [key, entry] of store) {
    if (now > entry.resetAt) store.delete(key);
  }
}

/**
 * Consumes one unit for `identifier` and reports whether the caller is within
 * the configured budget. Failed checks do not consume the allowance.
 */
export function checkRateLimit(identifier: string, config: RateLimitConfig): RateLimitResult {
  const { limit, windowMs, keyPrefix = "rl" } = config;
  const now = Date.now();
  pruneExpired(now);

  const key = `${keyPrefix}:${identifier}`;
  const existing = store.get(key);

  if (!existing || now > existing.resetAt) {
    const entry: RateLimitEntry = { count: 1, resetAt: now + windowMs };
    store.set(key, entry);
    return {
      success: true,
      limit,
      remaining: Math.max(0, limit - 1),
      resetAt: entry.resetAt,
      retryAfterSeconds: 0,
    };
  }

  if (existing.count >= limit) {
    return {
      success: false,
      limit,
      remaining: 0,
      resetAt: existing.resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    success: true,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
    retryAfterSeconds: 0,
  };
}

/** Test helper: clears all in-memory state. */
export function resetRateLimits(): void {
  store.clear();
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
}

export function tooManyRequestsResponse(result: RateLimitResult): NextResponse {
  return NextResponse.json(
    {
      error: "Too many requests",
      retry_after: result.retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        ...rateLimitHeaders(result),
        "Retry-After": String(result.retryAfterSeconds),
      },
    }
  );
}

/** Extracts a best-effort client identifier from forwarded headers. */
export function resolveClientKey(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip") ?? headers.get("cf-connecting-ip") ?? "anonymous";
}

/** Pre-configured policies for the app's write-heavy endpoints. */
export const RATE_LIMIT_POLICIES = {
  comments: { limit: 20, windowMs: 60_000, keyPrefix: "comments" },
  shares: { limit: 20, windowMs: 60_000, keyPrefix: "shares" },
  permissions: { limit: 40, windowMs: 60_000, keyPrefix: "permissions" },
  analytics: { limit: 300, windowMs: 60_000, keyPrefix: "analytics" },
  ai: { limit: 10, windowMs: 60_000, keyPrefix: "ai" },
  global: { limit: 300, windowMs: 60_000, keyPrefix: "global" },
} as const satisfies Record<string, RateLimitConfig>;

export type RateLimitPolicyName = keyof typeof RATE_LIMIT_POLICIES;

/**
 * Convenience wrapper returning a 429 response or `null` when the request is
 * allowed to proceed.
 */
export function enforceRateLimit(
  policy: RateLimitPolicyName,
  identifier: string
): NextResponse | null {
  const result = checkRateLimit(identifier, RATE_LIMIT_POLICIES[policy]);
  return result.success ? null : tooManyRequestsResponse(result);
}