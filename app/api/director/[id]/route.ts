import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseMovieId } from "@/lib/api/requestGuard";
import { getMovieDetails, getMovieKeywords, getPersonDetails, getPersonMovieCredits } from "@/lib/tmdb";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const revalidate = 86400;

export async function GET(req: NextRequest, context: RouteContext) {
  const limited = enforceRateLimit(req, "director", { maxRequests: 30, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { id } = await context.params;
  const personId = parseMovieId(id);
  if (!personId) {
    return NextResponse.json({ error: "유효하지 않은 감독 ID입니다." }, { status: 400 });
  }

  try {
    const [person, credits] = await Promise.all([
      getPersonDetails(personId),
      getPersonMovieCredits(personId),
    ]);

    const directedMovies = credits.crew
      .filter((movie) => movie.job === "Director" && movie.vote_count >= 10)
      .sort((a, b) => (a.release_date || "").localeCompare(b.release_date || ""));

    const keywordCandidates = directedMovies.slice(-12);
    const detailResults = await Promise.allSettled(
      directedMovies.map(async (movie) => ({
        movieId: movie.id,
        genres: (await getMovieDetails(movie.id)).genres.map((genre) => genre.name),
      })),
    );
    const genreMap = new Map<number, string[]>();
    for (const result of detailResults) {
      if (result.status !== "fulfilled") {
        continue;
      }
      genreMap.set(result.value.movieId, result.value.genres);
    }
    const keywordResults = await Promise.allSettled(
      keywordCandidates.map(async (movie) => ({
        movieId: movie.id,
        keywords: await getMovieKeywords(movie.id),
      })),
    );

    const keywordFreq = new Map<string, number>();
    for (const result of keywordResults) {
      if (result.status !== "fulfilled") {
        continue;
      }
      for (const keyword of result.value.keywords) {
        const normalized = keyword.trim().toLowerCase();
        if (!normalized) {
          continue;
        }
        keywordFreq.set(normalized, (keywordFreq.get(normalized) ?? 0) + 1);
      }
    }

    const topKeywords = Array.from(keywordFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([keyword]) => keyword);

    return NextResponse.json({
      person,
      movies: directedMovies.map((movie) => ({
        ...movie,
        genres: genreMap.get(movie.id) ?? [],
      })),
      topKeywords,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "감독 정보를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
