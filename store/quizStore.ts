"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface QuizStoreState {
  todayAttempts: number;
  isCompleted: boolean;
  streak: number;
  lastPlayedDate: string;
  score: number;
  applyTodayMeta: (payload: { attempts: number; completed: boolean; dateKey: string }) => void;
  submitResult: (payload: { correct: boolean; score: number; dateKey: string; attempts: number }) => void;
  resetForNewDay: (dateKey: string) => void;
}

function previousDateKey(dateKey: string): string {
  const base = new Date(`${dateKey}T00:00:00.000Z`);
  const prev = new Date(base.getTime() - 24 * 60 * 60 * 1000);
  return prev.toISOString().split("T")[0];
}

export const useQuizStore = create<QuizStoreState>()(
  persist(
    (set, get) => ({
      todayAttempts: 0,
      isCompleted: false,
      streak: 0,
      lastPlayedDate: "",
      score: 0,
      applyTodayMeta: ({ attempts, completed, dateKey }) => {
        const state = get();
        if (state.lastPlayedDate && state.lastPlayedDate !== dateKey && !completed) {
          set({ todayAttempts: 0, isCompleted: false, score: 0 });
        }
        set({
          todayAttempts: attempts,
          isCompleted: completed,
        });
      },
      submitResult: ({ correct, score, dateKey, attempts }) => {
        const state = get();
        const prevDate = previousDateKey(dateKey);
        const nextStreak = correct
          ? state.lastPlayedDate === prevDate
            ? state.streak + 1
            : state.lastPlayedDate === dateKey
              ? state.streak
              : 1
          : 0;
        set({
          isCompleted: true,
          todayAttempts: attempts,
          score,
          streak: nextStreak,
          lastPlayedDate: dateKey,
        });
      },
      resetForNewDay: (dateKey) => {
        const state = get();
        if (state.lastPlayedDate === dateKey) {
          return;
        }
        set({
          todayAttempts: 0,
          isCompleted: false,
          score: 0,
        });
      },
    }),
    {
      name: "cinetrack-quiz",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
