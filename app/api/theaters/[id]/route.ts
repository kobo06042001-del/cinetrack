import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseMovieId } from "@/lib/api/requestGuard";
import { getMovieDetails, isMovieNowPlayingInKr } from "@/lib/tmdb";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const limited = enforceRateLimit(_req, "theaters", { maxRequests: 20, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { id } = await context.params;
  const movieId = parseMovieId(id);

  if (!movieId) {
    return NextResponse.json({ error: "유효하지 않은 영화 ID입니다." }, { status: 400 });
  }

  try {
    const movie = await getMovieDetails(movieId);
    const nowPlayingInKr = await isMovieNowPlayingInKr(movieId);

    // Vercel 서버리스에서는 Playwright(Chromium) 번들이 비대하고 실행도 불안정해 비활성화한다.
    if (process.env.VERCEL === "1") {
      return NextResponse.json({
        cgv: false,
        lotteCinema: false,
        megaBox: false,
        checkedAt: new Date().toISOString(),
        days: [],
        nowPlayingInKr,
        theaterCrawlerDisabled: true,
      });
    }

    const { getTheaterSchedule } = await import("@/lib/crawler");
    const schedule = await getTheaterSchedule([movie.title, movie.original_title]);
    return NextResponse.json({ ...schedule, nowPlayingInKr });
  } catch (error) {
    const message = error instanceof Error ? error.message : "상영관 정보를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
