import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseLanguage, parseMovieId } from "@/lib/api/requestGuard";
import { getSimilarMovies } from "@/lib/tmdb";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, context: RouteContext) {
  const limited = enforceRateLimit(req, "similar", { maxRequests: 60, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { id } = await context.params;
  const movieId = parseMovieId(id);
  const language = parseLanguage(req.nextUrl.searchParams.get("language"), "ko-KR");

  if (!movieId) {
    return NextResponse.json({ error: "유효하지 않은 영화 ID입니다." }, { status: 400 });
  }

  try {
    const results = await getSimilarMovies(movieId, language);
    return NextResponse.json({ results });
  } catch (error) {
    const message = error instanceof Error ? error.message : "유사 영화 정보를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
