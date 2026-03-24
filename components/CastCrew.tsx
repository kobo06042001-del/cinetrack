"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { fetchWithRetry, isAbortError } from "@/lib/fetchWithTimeout";
import type { TMDBCastMember, TMDBCrewMember, TMDBMovieCredits } from "@/types/movie";

interface CastCrewProps {
  movieId: number;
}

export default function CastCrew({ movieId }: CastCrewProps) {
  const [credits, setCredits] = useState<TMDBMovieCredits>({ cast: [], crew: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetchWithRetry(`/api/credits/${movieId}`, {}, { retries: 1 });
        if (!res.ok) {
          throw new Error("정보를 불러올 수 없습니다.");
        }
        const data = (await res.json()) as TMDBMovieCredits;
        if (mounted) {
          setCredits({
            cast: data.cast ?? [],
            crew: data.crew ?? [],
          });
        }
      } catch (fetchError) {
        if (mounted) {
          setCredits({ cast: [], crew: [] });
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

  const castTop = useMemo<TMDBCastMember[]>(() => credits.cast.slice(0, 10), [credits.cast]);
  const crewTop = useMemo<TMDBCrewMember[]>(
    () =>
      credits.crew
        .filter((member) => member.job === "Director" || member.job === "Writer")
        .slice(0, 6),
    [credits.crew],
  );

  return (
    <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
      <h2 className="text-lg font-semibold">출연진 & 제작진</h2>
      {error ? <p className="text-sm text-[var(--text-secondary)]">{error}</p> : null}

      <div className="space-y-2">
        <h3 className="text-sm text-[var(--text-secondary)]">주요 출연진</h3>
        <div className="flex gap-3 overflow-x-auto pb-1">
          {loading ? (
            <p className="text-sm text-[var(--text-secondary)]">출연진 정보를 불러오는 중...</p>
          ) : castTop.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">출연진 정보가 없습니다.</p>
          ) : (
            castTop.map((cast) => {
              const profileUrl = cast.profile_path
                ? `https://image.tmdb.org/t/p/w185${cast.profile_path}`
                : "/placeholder-poster.svg";
              return (
                <article key={cast.id} className="min-w-28 space-y-1">
                  <div className="relative h-36 w-28 overflow-hidden rounded-md border border-[var(--border)]">
                    <Image src={profileUrl} alt={cast.name} fill className="object-cover" sizes="112px" />
                  </div>
                  <Link href={`/actor/${cast.id}`} className="line-clamp-1 text-sm font-medium hover:underline">
                    {cast.name}
                  </Link>
                  <p className="line-clamp-1 text-xs text-[var(--text-secondary)]">{cast.character}</p>
                </article>
              );
            })
          )}
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm text-[var(--text-secondary)]">주요 제작진</h3>
        {crewTop.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">제작진 정보가 없습니다.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {crewTop.map((crew) => (
              <li key={`${crew.id}-${crew.job}`} className="flex items-center justify-between rounded-md bg-[var(--bg-elevated)] px-3 py-2">
                {crew.job === "Director" ? (
                  <Link href={`/director/${crew.id}`} className="hover:underline">
                    {crew.name}
                  </Link>
                ) : (
                  <span>{crew.name}</span>
                )}
                <span className="text-[var(--text-secondary)]">{crew.job}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
