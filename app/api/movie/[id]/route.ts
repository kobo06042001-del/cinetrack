import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseMovieId } from "@/lib/api/requestGuard";
import { getMovieDetails, getYouTubeTrailerKey } from "@/lib/tmdb";

export const revalidate = 86400;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const limited = enforceRateLimit(_req, "movie-detail", { maxRequests: 80, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { id } = await context.params;
  const movieId = parseMovieId(id);

  if (!movieId) {
    return NextResponse.json({ error: "유효하지 않은 영화 ID입니다." }, { status: 400 });
  }

  try {
    const [movieResult, trailerResult] = await Promise.allSettled([
      getMovieDetails(movieId),
      getYouTubeTrailerKey(movieId),
    ]);

    if (movieResult.status === "rejected") {
      throw movieResult.reason;
    }

    const trailerKey = trailerResult.status === "fulfilled" ? trailerResult.value : null;
    return NextResponse.json({ movie: movieResult.value, trailerKey });
  } catch (error) {
    const message = error instanceof Error ? error.message : "영화 정보를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
