"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { WatchStatus, WatchlistMovie } from "@/types/movie";

interface WatchlistState {
  movies: WatchlistMovie[];
  initialized: boolean;
  hydrateFromServer: () => Promise<void>;
  upsertMovie: (movie: Omit<WatchlistMovie, "updatedAt"> & { status: WatchStatus }) => void;
  removeMovie: (id: number) => void;
  getMovieStatus: (id: number) => WatchStatus | null;
}

async function fetchServerWatchlist(): Promise<WatchlistMovie[] | null> {
  try {
    const response = await fetch("/api/watchlist", { method: "GET" });
    if (!response.ok) {
      return null;
    }
    const json = (await response.json()) as { movies?: WatchlistMovie[] };
    return json.movies ?? [];
  } catch {
    return null;
  }
}

async function upsertServerWatchlist(
  movie: Omit<WatchlistMovie, "updatedAt"> & { status: WatchStatus },
): Promise<void> {
  try {
    await fetch("/api/watchlist", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(movie),
    });
  } catch {
    // 네트워크 오류 시 로컬 상태를 유지하고 다음 동기화에서 복구한다.
  }
}

async function deleteServerWatchlist(movieId: number): Promise<void> {
  try {
    await fetch(`/api/watchlist/${movieId}`, {
      method: "DELETE",
    });
  } catch {
    // 삭제 실패 시에도 화면 사용성을 우선하기 위해 로컬 삭제를 유지한다.
  }
}

export const useWatchlistStore = create<WatchlistState>()(
  persist(
    (set, get) => ({
      movies: [],
      initialized: false,
      hydrateFromServer: async () => {
        if (get().initialized) {
          return;
        }

        const localMovies = get().movies;
        const serverMovies = await fetchServerWatchlist();
        if (!serverMovies) {
          set({ initialized: true });
          return;
        }

        if (serverMovies.length === 0 && localMovies.length > 0) {
          set({ initialized: true });
          await Promise.all(localMovies.map((movie) => upsertServerWatchlist(movie)));
          return;
        }

        set({
          movies: serverMovies,
          initialized: true,
        });
      },
      upsertMovie: (movie) => {
        const current = get().movies;
        const target: WatchlistMovie = { ...movie, updatedAt: Date.now() };
        const exists = current.some((item) => item.id === movie.id);
        const next = exists
          ? current.map((item) => (item.id === movie.id ? target : item))
          : [...current, target];
        set({ movies: next });
        void upsertServerWatchlist(movie);
      },
      removeMovie: (id) => {
        set({ movies: get().movies.filter((item) => item.id !== id) });
        void deleteServerWatchlist(id);
      },
      getMovieStatus: (id) => get().movies.find((item) => item.id === id)?.status ?? null,
    }),
    {
      name: "cinetrack-watchlist",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
