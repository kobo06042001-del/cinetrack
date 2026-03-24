import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseLanguage, parseSearchQuery } from "@/lib/api/requestGuard";
import { isMoodKey, MOOD_TO_PARAMS } from "@/lib/mood";
import { discoverMovies, searchMovies } from "@/lib/tmdb";

export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, "search", { maxRequests: 30, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const query = parseSearchQuery(req.nextUrl.searchParams.get("q"));
  const language = parseLanguage(req.nextUrl.searchParams.get("language"), "ko-KR");
  const moodParam = req.nextUrl.searchParams.get("mood");
  const mood = isMoodKey(moodParam) ? moodParam : null;

  try {
    if (mood && !query) {
      const params = MOOD_TO_PARAMS[mood];
      const results = await discoverMovies({
        language,
        with_genres: params.with_genres,
        with_keywords: params.with_keywords,
        sort_by: "popularity.desc",
      });
      return NextResponse.json({ results });
    }
    if (!query) {
      return NextResponse.json({ results: [] });
    }
    const results = await searchMovies(query, language);
    return NextResponse.json({ results });
  } catch (error) {
    const message = error instanceof Error ? error.message : "검색 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
