import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseMovieId } from "@/lib/api/requestGuard";
import { computeMovieDna, topTraits } from "@/lib/movieDna";
import { getMovieDetails, getMovieKeywords } from "@/lib/tmdb";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const revalidate = 86400;

export async function GET(req: NextRequest, context: RouteContext) {
  const limited = enforceRateLimit(req, "movie-dna", { maxRequests: 60, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { id } = await context.params;
  const movieId = parseMovieId(id);
  if (!movieId) {
    return NextResponse.json({ error: "유효하지 않은 영화 ID입니다." }, { status: 400 });
  }

  try {
    const [details, keywords] = await Promise.all([
      getMovieDetails(movieId, "ko-KR"),
      getMovieKeywords(movieId),
    ]);
    const dna = computeMovieDna({
      genreIds: details.genres.map((genre) => genre.id),
      keywords,
      voteAverage: details.vote_average,
      popularity: details.popularity,
      runtime: details.runtime,
      adult: false,
      originalLanguage: (details as { original_language?: string }).original_language ?? "en",
    });
    const traits = topTraits(dna, 3);
    return NextResponse.json({
      dna,
      topTraits: traits,
      similarMoodQuery: traits[0] ?? "emotion",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "DNA 분석 데이터를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
