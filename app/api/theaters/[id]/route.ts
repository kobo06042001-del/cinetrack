import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseMovieId } from "@/lib/api/requestGuard";
import { getTheaterSchedule } from "@/lib/crawler";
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
    const [schedule, nowPlayingInKr] = await Promise.all([
      getTheaterSchedule([movie.title, movie.original_title]),
      isMovieNowPlayingInKr(movieId),
    ]);
    const merged = {
      ...schedule,
      nowPlayingInKr,
    };
    return NextResponse.json(merged);
  } catch (error) {
    const message = error instanceof Error ? error.message : "상영관 정보를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
