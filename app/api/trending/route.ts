import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseLanguage } from "@/lib/api/requestGuard";
import { getTrendingMovies } from "@/lib/tmdb";

export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, "trending", { maxRequests: 50, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const language = parseLanguage(req.nextUrl.searchParams.get("language"), "ko-KR");

  try {
    const results = await getTrendingMovies(language);
    return NextResponse.json({ results });
  } catch (error) {
    const message = error instanceof Error ? error.message : "트렌딩 정보를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
