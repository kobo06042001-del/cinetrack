"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

import { useWatchlistStore } from "@/store/watchlistStore";
import type { WatchStatus } from "@/types/movie";

const FILTERS: Array<{ label: string; value: WatchStatus | "all" }> = [
  { label: "전체", value: "all" },
  { label: "보고싶다", value: "want" },
  { label: "보는 중", value: "watching" },
  { label: "봤다", value: "watched" },
];

export default function WatchlistPage() {
  const [filter, setFilter] = useState<WatchStatus | "all">("all");
  const movies = useWatchlistStore((state) => state.movies);

  const filtered = useMemo(
    () => (filter === "all" ? movies : movies.filter((movie) => movie.status === filter)),
    [filter, movies],
  );

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8 md:px-6">
      <h1 className="mb-4 text-2xl font-bold">내 위시리스트</h1>
      <div className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={`rounded-full border px-3 py-1 text-sm ${
              filter === item.value
                ? "border-transparent bg-[var(--accent)] text-white"
                : "border-[var(--border)] bg-[var(--bg-surface)] text-[var(--t2)] hover:border-[var(--accent-2)] hover:text-[var(--t1)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="text-[var(--text-secondary)]">저장된 영화가 없습니다.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filtered.map((movie) => {
            const posterUrl = movie.posterPath
              ? `https://image.tmdb.org/t/p/w500${movie.posterPath}`
              : "/placeholder-poster.svg";
            return (
              <article key={movie.id} className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-surface)]">
                <div className="relative aspect-[2/3]">
                  <Image
                    src={posterUrl}
                    alt={movie.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 50vw, 300px"
                    priority
                  />
                </div>
                <div className="space-y-1 p-3">
                  <h3 className="line-clamp-1 font-semibold">{movie.title}</h3>
                  <p className="text-sm text-[var(--text-secondary)]">{movie.releaseDate || "개봉일 미정"}</p>
                  <p className="text-xs text-[var(--accent-2)]">{movie.status}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
