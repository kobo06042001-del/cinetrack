"use client";

import Image from "next/image";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface DirectorMovie {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
  vote_average: number;
  popularity: number;
  genres: string[];
}

interface DirectorTimelineProps {
  movies: DirectorMovie[];
  topKeywords: string[];
}

interface TimelinePoint {
  id: number;
  title: string;
  year: number;
  vote: number;
  popularity: number;
  radius: number;
  poster: string | null;
}

interface TooltipPayload {
  payload: TimelinePoint;
}

function normalizeYear(releaseDate: string): number {
  const year = Number.parseInt(releaseDate.slice(0, 4), 10);
  return Number.isFinite(year) ? year : new Date().getFullYear();
}

function computeConsistencyScore(movies: DirectorMovie[]): number {
  const genreCounter = new Map<string, number>();
  let total = 0;
  for (const movie of movies) {
    for (const genre of movie.genres) {
      genreCounter.set(genre, (genreCounter.get(genre) ?? 0) + 1);
      total += 1;
    }
  }
  if (total === 0) {
    return 0;
  }
  const topThree = Array.from(genreCounter.values())
    .sort((a, b) => b - a)
    .slice(0, 3)
    .reduce((sum, count) => sum + count, 0);
  return Math.round((topThree / total) * 100);
}

export default function DirectorTimeline({ movies, topKeywords }: DirectorTimelineProps) {
  const router = useRouter();
  const points = useMemo<TimelinePoint[]>(
    () =>
      movies.map((movie) => ({
        id: movie.id,
        title: movie.title,
        year: normalizeYear(movie.release_date),
        vote: Number(movie.vote_average.toFixed(1)),
        popularity: movie.popularity,
        radius: Math.max(6, Math.min(18, 6 + movie.popularity / 10)),
        poster: movie.poster_path ? `https://image.tmdb.org/t/p/w185${movie.poster_path}` : null,
      })),
    [movies],
  );

  const consistencyScore = useMemo(() => computeConsistencyScore(movies), [movies]);
  const tags = topKeywords.slice(0, 3);

  return (
    <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">세계관 타임라인</h2>
        <span className="rounded-full border border-[var(--yel)] px-3 py-1 text-xs text-[var(--yel)]">
          세계관 일관성 {consistencyScore}점
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {tags.length ? tags.map((tag) => (
          <span key={tag} className="rounded-full border border-[var(--border)] px-3 py-1 text-xs text-[var(--text-secondary)]">
            #{tag}
          </span>
        )) : (
          <span className="text-sm text-[var(--text-secondary)]">추출된 키워드가 없습니다.</span>
        )}
      </div>

      <div className="h-[380px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points}>
            <CartesianGrid stroke="rgba(215,224,239,0.2)" />
            <XAxis dataKey="year" tick={{ fill: "#d7e0ef", fontSize: 11 }} />
            <YAxis domain={[0, 10]} tick={{ fill: "#d7e0ef", fontSize: 11 }} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) {
                  return null;
                }
                const item = (payload[0] as TooltipPayload).payload;
                return (
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="flex items-center gap-2">
                      {item.poster ? (
                        <Image
                          src={item.poster}
                          alt={item.title}
                          width={48}
                          height={72}
                          className="rounded object-cover"
                        />
                      ) : null}
                      <div>
                        <p className="text-sm font-semibold">{item.title}</p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {item.year} · 평점 {item.vote}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Line type="monotone" dataKey="vote" stroke="#7fb2ff" strokeWidth={1} dot={false} />
            <Scatter
              dataKey="vote"
              fill="#e1bf54"
              shape={(props) => {
                const { cx, cy, payload } = props as {
                  cx?: number;
                  cy?: number;
                  payload: TimelinePoint;
                };
                if (typeof cx !== "number" || typeof cy !== "number") {
                  return null;
                }
                return (
                  <g onClick={() => router.push(`/movie/${payload.id}`)} style={{ cursor: "pointer" }}>
                    <circle cx={cx} cy={cy} r={payload.radius} fill="rgba(14,22,36,0.9)" stroke="#e1bf54" strokeWidth={2} />
                  </g>
                );
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
