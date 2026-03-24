"use client";

import { useMemo } from "react";

import { useWatchlistStore } from "@/store/watchlistStore";
import type { WatchStatus } from "@/types/movie";

interface WatchlistButtonProps {
  movie: {
    id: number;
    title: string;
    posterPath: string | null;
    releaseDate: string;
  };
}

const STATUS_OPTIONS: Array<{ label: string; value: WatchStatus }> = [
  { label: "보고싶다", value: "want" },
  { label: "보는 중", value: "watching" },
  { label: "봤다", value: "watched" },
];

export default function WatchlistButton({ movie }: WatchlistButtonProps) {
  const { getMovieStatus, removeMovie, upsertMovie } = useWatchlistStore();
  const currentStatus = getMovieStatus(movie.id);

  const buttonClass = useMemo(
    () =>
      "rounded-full border border-[var(--border)] px-3 py-1 text-sm transition hover:bg-[var(--bg-elevated)]",
    [],
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {STATUS_OPTIONS.map((option) => {
        const isActive = currentStatus === option.value;
        return (
          <button
            key={option.value}
            type="button"
            className={`${buttonClass} ${isActive ? "bg-[var(--accent)] text-white" : ""}`}
            onClick={() => {
              if (isActive) {
                removeMovie(movie.id);
                return;
              }
              upsertMovie({
                id: movie.id,
                title: movie.title,
                posterPath: movie.posterPath,
                releaseDate: movie.releaseDate,
                status: option.value,
              });
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
