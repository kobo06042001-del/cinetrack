import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseMovieId } from "@/lib/api/requestGuard";
import { getWatchProviders } from "@/lib/tmdb";

export const revalidate = 86400;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, context: RouteContext) {
  const limited = enforceRateLimit(req, "ott", { maxRequests: 60, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { id } = await context.params;
  const movieId = parseMovieId(id);

  if (!movieId) {
    return NextResponse.json({ error: "유효하지 않은 영화 ID입니다." }, { status: 400 });
  }

  try {
    const providers = await getWatchProviders(movieId);
    return NextResponse.json(providers);
  } catch (error) {
    const message = error instanceof Error ? error.message : "OTT 정보를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
