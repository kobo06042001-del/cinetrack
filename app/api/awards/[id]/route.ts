import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseMovieId } from "@/lib/api/requestGuard";
import { getOMDbAwards } from "@/lib/omdb";
import { getMovieDetail } from "@/lib/tmdb";

export const revalidate = 86400;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, context: RouteContext) {
  const limited = enforceRateLimit(req, "awards", { maxRequests: 45, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { id } = await context.params;
  const movieId = parseMovieId(id);

  if (!movieId) {
    return NextResponse.json({ error: "유효하지 않은 영화 ID입니다." }, { status: 400 });
  }

  try {
    const detail = await getMovieDetail(id);
    const awards = await getOMDbAwards(detail.imdb_id ?? null);
    return NextResponse.json(awards);
  } catch (error) {
    const message = error instanceof Error ? error.message : "시상 경력을 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
