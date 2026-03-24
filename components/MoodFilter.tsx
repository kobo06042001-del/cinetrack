"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import type { MoodKey } from "@/lib/mood";
import { useMoodStore } from "@/store/moodStore";

interface MoodFilterProps {
  currentMood?: MoodKey | null;
}

const MOOD_LABELS: Array<{ mood: MoodKey; label: string; emoji: string }> = [
  { mood: "tension", label: "긴장감 넘치는", emoji: "😰" },
  { mood: "emotion", label: "감성적인", emoji: "😢" },
  { mood: "action", label: "액션", emoji: "💥" },
  { mood: "darkTone", label: "어두운", emoji: "🌑" },
  { mood: "comedy", label: "유쾌한", emoji: "😂" },
  { mood: "mindBending", label: "생각하게 되는", emoji: "🤯" },
];

export default function MoodFilter({ currentMood = null }: MoodFilterProps) {
  const router = useRouter();
  const { selectedMood, setMood } = useMoodStore();

  useEffect(() => {
    if (currentMood) {
      setMood(currentMood);
    }
  }, [currentMood, setMood]);

  return (
    <section className="mx-auto mt-3 flex w-full max-w-6xl flex-wrap gap-2 px-4 md:px-6">
      {MOOD_LABELS.map((item) => {
        const active = selectedMood === item.mood;
        return (
          <button
            key={item.mood}
            type="button"
            onClick={() => {
              const next = active ? null : item.mood;
              setMood(next);
              if (next) {
                router.push(`/search?mood=${next}`);
              } else {
                router.push("/search");
              }
            }}
            className={`rounded-full border px-3 py-1 text-xs transition ${
              active
                ? "border-[var(--accent)] bg-[rgba(204,76,62,0.2)] text-[var(--text-primary)]"
                : "border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-2)] hover:text-[var(--text-primary)]"
            }`}
          >
            {item.emoji} {item.label}
          </button>
        );
      })}
    </section>
  );
}
