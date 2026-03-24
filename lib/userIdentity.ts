import { randomUUID } from "node:crypto";

import type { NextRequest } from "next/server";

export const USER_COOKIE_NAME = "cinetrack_uid";

export function ensureUserIdFromRequest(req: NextRequest): { userId: string; shouldSetCookie: boolean } {
  const existing = req.cookies.get(USER_COOKIE_NAME)?.value?.trim();
  if (existing) {
    return { userId: existing, shouldSetCookie: false };
  }
  return { userId: randomUUID(), shouldSetCookie: true };
}
