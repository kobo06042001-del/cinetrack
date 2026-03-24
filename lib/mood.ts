export type MoodKey = "tension" | "emotion" | "action" | "darkTone" | "comedy" | "mindBending";

export const MOOD_TO_PARAMS: Record<
  MoodKey,
  {
    with_genres?: string;
    with_keywords?: string;
  }
> = {
  tension: { with_genres: "53,27", with_keywords: "thriller" },
  emotion: { with_genres: "18,10749" },
  action: { with_genres: "28,12" },
  darkTone: { with_genres: "80,53", with_keywords: "noir" },
  comedy: { with_genres: "35" },
  mindBending: { with_genres: "878,9648", with_keywords: "mystery" },
};

export function isMoodKey(value: string | null): value is MoodKey {
  if (!value) {
    return false;
  }
  return value in MOOD_TO_PARAMS;
}
