import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseMovieId } from "@/lib/api/requestGuard";

export const revalidate = 86400;

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface TMDBVideoItem {
  key?: string;
  name?: string;
  type?: string;
  site?: string;
}

async function fetchTrailers(movieId: string, language: "ko-KR" | "en-US", apiKey: string) {
  const res = await fetch(
    `https://api.themoviedb.org/3/movie/${movieId}/videos?api_key=${apiKey}&language=${language}`,
    { next: { revalidate: 86400 } },
  );
  const data = (await res.json()) as { results?: TMDBVideoItem[] };
  return (data.results ?? []).filter(
    (video) => video.type === "Trailer" && video.site === "YouTube",
  );
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const limited = enforceRateLimit(_req, "movie-videos", { maxRequests: 60, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const movieId = parseMovieId(id);
  if (!movieId) {
    return NextResponse.json({ key: null, name: null, embedUrl: null }, { status: 400 });
  }

  const apiKey = process.env.TMDB_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ key: null, name: null, embedUrl: null });
  }

  try {
    let trailers = await fetchTrailers(String(movieId), "ko-KR", apiKey);

    if (trailers.length === 0) {
      trailers = await fetchTrailers(String(movieId), "en-US", apiKey);
    }

    const trailer = trailers[0] ?? null;

    return NextResponse.json({
      key: trailer?.key ?? null,
      name: trailer?.name ?? null,
      embedUrl: trailer?.key
        ? `https://www.youtube.com/embed/${trailer.key}?autoplay=1`
        : null,
    });
  } catch {
    return NextResponse.json({ key: null, name: null, embedUrl: null });
  }
}
