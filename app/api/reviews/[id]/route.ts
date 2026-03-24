import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseLanguage, parseMovieId } from "@/lib/api/requestGuard";
import { getMovieReviews } from "@/lib/tmdb";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, context: RouteContext) {
  const limited = enforceRateLimit(req, "reviews", { maxRequests: 45, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { id } = await context.params;
  const movieId = parseMovieId(id);
  const language = parseLanguage(req.nextUrl.searchParams.get("language"), "en-US");

  if (!movieId) {
    return NextResponse.json({ error: "유효하지 않은 영화 ID입니다." }, { status: 400 });
  }

  try {
    const results = await getMovieReviews(movieId, language);
    return NextResponse.json({ results: results.slice(0, 3) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "리뷰 정보를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
