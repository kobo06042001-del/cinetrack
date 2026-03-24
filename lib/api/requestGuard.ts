import { NextRequest, NextResponse } from "next/server";

import { parseLanguage, parseMovieId, parseSearchQuery } from "@/lib/api/validators";

const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 60;

type BucketState = {
  count: number;
  resetAt: number;
};

const rateLimitBuckets = new Map<string, BucketState>();

function nowMs(): number {
  return Date.now();
}

function cleanupRateLimitStore(currentTime: number): void {
  for (const [key, state] of rateLimitBuckets.entries()) {
    if (state.resetAt <= currentTime) {
      rateLimitBuckets.delete(key);
    }
  }
}

function getClientIdentifier(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const [first] = forwarded.split(",");
    return first.trim();
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  return "unknown";
}

export function enforceRateLimit(
  req: NextRequest,
  bucketName: string,
  options?: {
    windowMs?: number;
    maxRequests?: number;
  },
): NextResponse | null {
  const windowMs = options?.windowMs ?? DEFAULT_WINDOW_MS;
  const maxRequests = options?.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const currentTime = nowMs();
  const clientId = getClientIdentifier(req);
  const key = `${bucketName}:${clientId}`;

  cleanupRateLimitStore(currentTime);

  const state = rateLimitBuckets.get(key);
  if (!state || state.resetAt <= currentTime) {
    rateLimitBuckets.set(key, {
      count: 1,
      resetAt: currentTime + windowMs,
    });
    return null;
  }

  if (state.count >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((state.resetAt - currentTime) / 1000));
    return NextResponse.json(
      { error: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요." },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds),
        },
      },
    );
  }

  rateLimitBuckets.set(key, {
    count: state.count + 1,
    resetAt: state.resetAt,
  });
  return null;
}

export { parseLanguage, parseMovieId, parseSearchQuery };
