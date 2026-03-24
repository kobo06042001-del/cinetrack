import type { MovieDna } from "@/types/movie";

const TRAIT_KEYWORDS: Record<keyof MovieDna, string[]> = {
  tension: ["thriller", "suspense", "tension", "chase", "survival", "murder", "crime"],
  emotion: ["love", "family", "friendship", "grief", "romance", "emotion"],
  action: ["action", "fight", "explosion", "war", "superhero", "battle"],
  darkTone: ["dark", "noir", "crime", "murder", "violence", "revenge", "corruption"],
  comedy: ["comedy", "humor", "satire", "parody", "funny"],
  mindBending: ["twist", "mystery", "sci-fi", "time travel", "dystopia", "dream"],
};

const GENRE_TRAIT_BOOST: Array<{ genreId: number; trait: keyof MovieDna; boost: number }> = [
  { genreId: 53, trait: "tension", boost: 34 },
  { genreId: 27, trait: "tension", boost: 26 },
  { genreId: 18, trait: "emotion", boost: 30 },
  { genreId: 10749, trait: "emotion", boost: 28 },
  { genreId: 28, trait: "action", boost: 36 },
  { genreId: 12, trait: "action", boost: 24 },
  { genreId: 80, trait: "darkTone", boost: 32 },
  { genreId: 9648, trait: "mindBending", boost: 26 },
  { genreId: 878, trait: "mindBending", boost: 34 },
  { genreId: 35, trait: "comedy", boost: 36 },
];

interface ComputeDnaInput {
  genreIds: number[];
  keywords: string[];
  voteAverage: number;
  popularity: number;
  runtime: number | null;
  adult: boolean;
  originalLanguage: string;
}

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function computeMovieDna(input: ComputeDnaInput): MovieDna {
  const keywordBlob = input.keywords.map((keyword) => keyword.toLowerCase()).join(" ");
  const base: MovieDna = {
    tension: 20,
    emotion: 20,
    action: 20,
    darkTone: 20,
    comedy: 20,
    mindBending: 20,
  };

  for (const boost of GENRE_TRAIT_BOOST) {
    if (input.genreIds.includes(boost.genreId)) {
      base[boost.trait] += boost.boost;
    }
  }

  for (const trait of Object.keys(TRAIT_KEYWORDS) as Array<keyof MovieDna>) {
    for (const keyword of TRAIT_KEYWORDS[trait]) {
      if (keywordBlob.includes(keyword)) {
        base[trait] += 8;
      }
    }
  }

  const qualityBonus = Math.max(0, input.voteAverage - 6) * 3;
  base.emotion += qualityBonus;
  base.mindBending += qualityBonus * 0.6;
  base.action += Math.min(16, input.popularity / 30);
  base.tension += input.adult ? 6 : 0;
  if ((input.runtime ?? 0) >= 140) {
    base.mindBending += 6;
    base.emotion += 4;
  }
  if (input.originalLanguage !== "en") {
    base.emotion += 3;
  }

  return {
    tension: clampScore(base.tension),
    emotion: clampScore(base.emotion),
    action: clampScore(base.action),
    darkTone: clampScore(base.darkTone),
    comedy: clampScore(base.comedy),
    mindBending: clampScore(base.mindBending),
  };
}

export function topTraits(dna: MovieDna, count = 3): Array<keyof MovieDna> {
  return (Object.entries(dna) as Array<[keyof MovieDna, number]>)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([trait]) => trait);
}
