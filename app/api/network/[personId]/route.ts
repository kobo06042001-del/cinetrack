import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseMovieId } from "@/lib/api/requestGuard";
import { getMovieCredits, getPersonDetails, getPersonMovieCredits, getTrendingMovies } from "@/lib/tmdb";
import type { NetworkEdge, NetworkNode, TMDBPersonMovieCreditItem } from "@/types/movie";

interface RouteContext {
  params: Promise<{ personId: string }>;
}

interface CollaboratorState {
  id: number;
  name: string;
  profilePath: string | null;
  count: number;
  popularity: number;
}

function pickRepresentativeMovies(
  credits: TMDBPersonMovieCreditItem[],
  limit: number,
): TMDBPersonMovieCreditItem[] {
  return [...credits]
    .filter((item) => item.vote_count >= 10)
    .sort((a, b) => b.popularity - a.popularity || b.vote_count - a.vote_count)
    .slice(0, limit);
}

export async function GET(req: NextRequest, context: RouteContext) {
  const limited = enforceRateLimit(req, "network", { maxRequests: 20, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { personId } = await context.params;
  const parsedId = parseMovieId(personId);
  if (!parsedId) {
    return NextResponse.json({ error: "유효하지 않은 인물 ID입니다." }, { status: 400 });
  }

  try {
    const [person, movieCredits, trendingMovies] = await Promise.all([
      getPersonDetails(parsedId),
      getPersonMovieCredits(parsedId),
      getTrendingMovies("ko-KR"),
    ]);

    const trendingSet = new Set(trendingMovies.slice(0, 20).map((movie) => movie.id));
    const representativeMovies = pickRepresentativeMovies(
      [...movieCredits.cast, ...movieCredits.crew.filter((item) => item.job === "Director")],
      12,
    );

    const movieCreditSet = new Set<number>(representativeMovies.map((movie) => movie.id));
    const creditResults = await Promise.allSettled(
      representativeMovies.map(async (movie) => ({
        movie,
        credits: await getMovieCredits(movie.id),
      })),
    );

    const collaboratorMap = new Map<number, CollaboratorState>();
    for (const result of creditResults) {
      if (result.status !== "fulfilled") {
        continue;
      }
      const { credits } = result.value;

      for (const crew of credits.crew) {
        if (crew.job !== "Director" || crew.id === parsedId) {
          continue;
        }
        const prev = collaboratorMap.get(crew.id);
        collaboratorMap.set(crew.id, {
          id: crew.id,
          name: crew.name,
          profilePath: null,
          count: (prev?.count ?? 0) + 1,
          popularity: prev?.popularity ?? 0,
        });
      }

      for (const cast of credits.cast.slice(0, 12)) {
        if (cast.id === parsedId) {
          continue;
        }
        const prev = collaboratorMap.get(cast.id);
        collaboratorMap.set(cast.id, {
          id: cast.id,
          name: cast.name,
          profilePath: cast.profile_path,
          count: (prev?.count ?? 0) + 1,
          popularity: prev?.popularity ?? 0,
        });
      }
    }

    const collaborators = Array.from(collaboratorMap.values()).filter((personState) => personState.count >= 3);
    const nodes: NetworkNode[] = [
      {
        id: `person-${person.id}`,
        type: "person",
        label: person.name,
        imageUrl: person.profile_path ? `https://image.tmdb.org/t/p/w185${person.profile_path}` : null,
        popularity: Math.max(1, person.popularity),
        isTrending: false,
      },
      ...representativeMovies.map((movie) => ({
        id: `movie-${movie.id}`,
        type: "movie" as const,
        label: movie.title,
        imageUrl: movie.poster_path ? `https://image.tmdb.org/t/p/w185${movie.poster_path}` : null,
        popularity: Math.max(1, movie.popularity),
        isTrending: trendingSet.has(movie.id),
      })),
      ...collaborators.map((collaborator) => ({
        id: `person-${collaborator.id}`,
        type: "person" as const,
        label: collaborator.name,
        imageUrl: collaborator.profilePath
          ? `https://image.tmdb.org/t/p/w185${collaborator.profilePath}`
          : null,
        popularity: Math.max(1, collaborator.popularity),
        isTrending: false,
      })),
    ];

    const edges: NetworkEdge[] = [];
    for (const movie of representativeMovies) {
      const isDirected = movieCredits.crew.some(
        (item) => item.id === movie.id && item.job === "Director",
      );
      edges.push({
        source: `person-${parsedId}`,
        target: `movie-${movie.id}`,
        type: isDirected ? "directed" : "acted",
        weight: 1,
      });
    }
    for (const collaborator of collaborators) {
      edges.push({
        source: `person-${parsedId}`,
        target: `person-${collaborator.id}`,
        type: "collaborated",
        weight: Math.min(4, collaborator.count),
      });
    }

    return NextResponse.json({
      nodes,
      edges,
      centerPerson: {
        id: person.id,
        name: person.name,
      },
      movieIds: Array.from(movieCreditSet),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "관계망 데이터를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
