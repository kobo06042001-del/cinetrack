"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { MoodKey } from "@/lib/mood";

interface MoodStoreState {
  selectedMood: MoodKey | null;
  setMood: (mood: MoodKey | null) => void;
}

export const useMoodStore = create<MoodStoreState>()(
  persist(
    (set) => ({
      selectedMood: null,
      setMood: (selectedMood) => set({ selectedMood }),
    }),
    {
      name: "cinetrack-mood",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
