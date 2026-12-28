import type { NextFunction, Request, Response } from "express";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 120;
const MAX_TRACKED_KEYS = 5_000;
const IP_TOKEN_REGEX = /^[0-9a-fA-F:.]{2,64}$/;

const globalForRateLimit = globalThis as typeof globalThis & {
  __commandCenterRateLimit?: Map<string, RateLimitBucket>;
};

function getBuckets(): Map<string, RateLimitBucket> {
  return (globalForRateLimit.__commandCenterRateLimit ??= new Map());
}

function normalizeIpCandidate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/^\[|\]$/g, "");
  if (!trimmed || trimmed.length > 64) return null;
  return IP_TOKEN_REGEX.test(trimmed) ? trimmed : null;
}

function getHeaderSingle(req: Request, name: string): string | null {
  const val = req.headers[name.toLowerCase()];
  if (typeof val === "string") return val;
  if (Array.isArray(val) && typeof val[0] === "string") return val[0];
  return null;
}

/**
 * Fail-closed client IP extraction behind a reverse proxy.
 * Ignores X-Real-IP / X-Forwarded-For unless explicitly enabled via env vars.
 */
export function getClientIp(req: Request): string {
  const trustRealIp = process.env.TRUST_REAL_IP_HEADER === "true";
  if (trustRealIp) {
    const realIp = normalizeIpCandidate(getHeaderSingle(req, "x-real-ip"));
    if (realIp) return realIp;
  }

  const parsedHops = Number.parseInt(process.env.TRUST_PROXY_HOPS ?? "0", 10);
  const trustedHops =
    Number.isFinite(parsedHops) && parsedHops >= 1 ? parsedHops : 0;

  if (trustedHops >= 1) {
    const forwarded = getHeaderSingle(req, "x-forwarded-for");
    if (forwarded) {
      const hops = forwarded
        .split(",")
        .map((part) => normalizeIpCandidate(part))
        .filter((ip): ip is string => ip !== null);

      if (hops.length > 0) {
        const idx = Math.max(0, hops.length - trustedHops);
        return hops[idx];
      }
    }
  }

  return (
    normalizeIpCandidate(req.socket?.remoteAddress?.replace(/^::ffff:/, "")) ??
    "local"
  );
}

function pruneBuckets(
  buckets: Map<string, RateLimitBucket>,
  now: number,
): void {
  for (const [k, b] of buckets.entries()) {
    if (b.resetAt <= now) {
      buckets.delete(k);
    }
  }
  while (buckets.size >= MAX_TRACKED_KEYS) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey === undefined) break;
    buckets.delete(oldestKey);
  }
}

export function createRateLimitMiddleware(options?: {
  bucketKey?: string;
  maxRequests?: number;
  windowMs?: number;
}) {
  const maxRequests = options?.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const windowMs = options?.windowMs ?? DEFAULT_WINDOW_MS;

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = getClientIp(req);
    const key = options?.bucketKey ? `${options.bucketKey}:${ip}` : ip;

    const buckets = getBuckets();
    const now = Date.now();
    const current = buckets.get(key);

    if (!current || current.resetAt <= now) {
      if (buckets.size >= MAX_TRACKED_KEYS) {
        pruneBuckets(buckets, now);
      }
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    current.count += 1;
    if (current.count > maxRequests) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((current.resetAt - now) / 1000),
      );
      res
        .status(429)
        .setHeader("Retry-After", String(retryAfterSec))
        .setHeader("X-RateLimit-Limit", String(maxRequests))
        .setHeader("X-RateLimit-Remaining", "0")
        .json({
          error: "Too many requests. Please try again shortly.",
        });
      return;
    }

    next();
  };
}
