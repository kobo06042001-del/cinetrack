import Image from "next/image";
import { notFound } from "next/navigation";

import DirectorTimeline from "@/components/DirectorTimeline";
import MovieCard from "@/components/MovieCard";
import NetworkGraph from "@/components/NetworkGraph";
import { getMovieDetails, getMovieKeywords, getPersonDetails, getPersonMovieCredits } from "@/lib/tmdb";
import type { TMDBMovieSummary, TMDBPersonMovieCreditItem } from "@/types/movie";

interface ActorPageProps {
  params: Promise<{ id: string }>;
}

function toMovieSummary(movie: TMDBPersonMovieCreditItem): TMDBMovieSummary {
  return {
    id: movie.id,
    title: movie.title,
    original_title: movie.title,
    overview: "",
    poster_path: movie.poster_path,
    backdrop_path: null,
    release_date: movie.release_date,
    vote_average: movie.vote_average,
    vote_count: movie.vote_count,
    popularity: movie.popularity,
  };
}

export default async function ActorPage({ params }: ActorPageProps) {
  const { id } = await params;
  const personId = Number.parseInt(id, 10);
  if (!Number.isFinite(personId)) {
    notFound();
  }

  const [personResult, creditsResult] = await Promise.allSettled([
    getPersonDetails(personId),
    getPersonMovieCredits(personId),
  ]);
  if (personResult.status !== "fulfilled" || creditsResult.status !== "fulfilled") {
    notFound();
  }

  const person = personResult.value;
  const credits = creditsResult.value;

  const actedMovies = credits.cast
    .filter((movie) => movie.vote_count >= 10)
    .sort((a, b) => (a.release_date || "").localeCompare(b.release_date || ""));
  const detailResults = await Promise.allSettled(
    actedMovies.map(async (movie) => ({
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
    actedMovies.slice(-12).map(async (movie) => getMovieKeywords(movie.id)),
  );
  const keywordCounter = new Map<string, number>();
  for (const result of keywordResults) {
    if (result.status !== "fulfilled") {
      continue;
    }
    for (const keyword of result.value) {
      const normalized = keyword.toLowerCase().trim();
      if (!normalized) {
        continue;
      }
      keywordCounter.set(normalized, (keywordCounter.get(normalized) ?? 0) + 1);
    }
  }
  const topKeywords = Array.from(keywordCounter.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([keyword]) => keyword);

  const profileUrl = person.profile_path
    ? `https://image.tmdb.org/t/p/w500${person.profile_path}`
    : "/placeholder-poster.svg";

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl space-y-6 px-4 py-8 md:px-6">
      <section className="grid gap-6 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 md:grid-cols-[220px_1fr]">
        <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-[var(--border)]">
          <Image src={profileUrl} alt={person.name} fill className="object-cover" sizes="220px" />
        </div>
        <div className="space-y-3">
          <h1 className="text-3xl font-bold">{person.name}</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {person.known_for_department || "배우"} · {person.place_of_birth || "출생지 정보 없음"}
          </p>
          <p className="line-clamp-6 text-sm text-[var(--text-secondary)]">
            {person.biography || "약력 정보가 없습니다."}
          </p>
          <div className="flex flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
            <span className="rounded-full border border-[var(--border)] px-3 py-1">
              출연작 {actedMovies.length}편
            </span>
            <span className="rounded-full border border-[var(--border)] px-3 py-1">
              인기 지수 {person.popularity.toFixed(1)}
            </span>
            <span className="rounded-full border border-[var(--border)] px-3 py-1">
              수상 이력: 대표 출연작 기준
            </span>
          </div>
        </div>
      </section>

      <NetworkGraph personId={personId} />

      <DirectorTimeline
        movies={actedMovies.map((movie) => ({ ...movie, genres: genreMap.get(movie.id) ?? [] }))}
        topKeywords={topKeywords}
      />

      <section className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
        <h2 className="text-lg font-semibold">출연작 타임라인</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {actedMovies.map((movie, index) => (
            <MovieCard key={movie.id} movie={toMovieSummary(movie)} index={index} />
          ))}
        </div>
      </section>
    </main>
  );
}
