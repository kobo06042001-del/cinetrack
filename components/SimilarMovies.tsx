"use client";

import { useEffect, useState } from "react";

import MovieCard from "@/components/MovieCard";
import { fetchWithRetry, isAbortError } from "@/lib/fetchWithTimeout";
import type { TMDBMovieSummary } from "@/types/movie";

interface SimilarMoviesProps {
  movieId: number;
}

export default function SimilarMovies({ movieId }: SimilarMoviesProps) {
  const [movies, setMovies] = useState<TMDBMovieSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetchWithRetry(`/api/similar/${movieId}`, {}, { retries: 1 });
        if (!res.ok) {
          throw new Error("정보를 불러올 수 없습니다.");
        }
        const data = (await res.json()) as { results: TMDBMovieSummary[] };
        if (mounted) {
          setMovies((data.results ?? []).slice(0, 10));
        }
      } catch (fetchError) {
        if (mounted) {
          setMovies([]);
          setError(
            isAbortError(fetchError)
              ? "정보를 불러올 수 없습니다."
              : fetchError instanceof Error
                ? fetchError.message
                : "정보를 불러올 수 없습니다.",
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    void run();
    return () => {
      mounted = false;
    };
  }, [movieId]);

  return (
    <section className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
      <h2 className="text-lg font-semibold">이런 영화도 있어요</h2>
      {loading ? (
        <p className="text-sm text-[var(--text-secondary)]">유사 영화를 불러오는 중...</p>
      ) : error ? (
        <p className="text-sm text-[var(--text-secondary)]">{error}</p>
      ) : movies.length === 0 ? (
        <p className="text-sm text-[var(--text-secondary)]">유사 영화 정보가 없습니다.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {movies.map((movie, index) => (
            <MovieCard key={movie.id} movie={movie} index={index} />
          ))}
        </div>
      )}
    </section>
  );
}
