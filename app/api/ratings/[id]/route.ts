import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseMovieId } from "@/lib/api/requestGuard";
import { getOMDbRatings } from "@/lib/omdb";
import { getMovieDetails } from "@/lib/tmdb";

export const revalidate = 86400;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const limited = enforceRateLimit(_req, "ratings", { maxRequests: 60, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { id } = await context.params;
  const movieId = parseMovieId(id);
  if (!movieId) {
    return NextResponse.json({ error: "유효하지 않은 영화 ID입니다." }, { status: 400 });
  }

  try {
    const movie = await getMovieDetails(movieId, "ko-KR");
    const omdb = await getOMDbRatings(movie.imdb_id ?? null);

    return NextResponse.json({
      tmdb: movie.vote_average ? Number(movie.vote_average).toFixed(1) : null,
      tmdbVotes: movie.vote_count ?? null,
      imdb: omdb?.imdb ?? null,
      imdbVotes: omdb?.imdbVotes ?? null,
      rottenTomatoes: omdb?.rottenTomatoes ?? null,
      metacritic: omdb?.metacritic ?? null,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "평점 데이터를 불러올 수 없습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
