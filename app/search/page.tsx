import MoodFilter from "@/components/MoodFilter";
import MovieCard from "@/components/MovieCard";
import SearchBar from "@/components/SearchBar";
import { isMoodKey, MOOD_TO_PARAMS, type MoodKey } from "@/lib/mood";
import { discoverMovies, getTrendingMovies, searchMovies } from "@/lib/tmdb";
import type { TMDBMovieSummary } from "@/types/movie";

interface SearchPageProps {
  searchParams: Promise<{ q?: string; mood?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "", mood: moodRaw = "" } = await searchParams;
  const mood: MoodKey | null = isMoodKey(moodRaw) ? moodRaw : null;
  let results: TMDBMovieSummary[] = [];
  let recommendations: TMDBMovieSummary[] = [];

  if (mood && !q) {
    try {
      const params = MOOD_TO_PARAMS[mood];
      results = await discoverMovies({
        language: "ko-KR",
        with_genres: params.with_genres,
        with_keywords: params.with_keywords,
        sort_by: "popularity.desc",
      });
    } catch {
      results = [];
    }
  } else if (q) {
    const [koResult, enResult] = await Promise.allSettled([
      searchMovies(q, "ko-KR"),
      searchMovies(q, "en-US"),
    ]);
    const ko = koResult.status === "fulfilled" ? koResult.value : [];
    const en = enResult.status === "fulfilled" ? enResult.value : [];
    const merged = [...ko, ...en];
    results = merged.filter((movie, index, list) => {
      return list.findIndex((item) => item.id === movie.id) === index;
    });
  }

  if (results.length === 0) {
    try {
      const trending = await getTrendingMovies("ko-KR");
      recommendations = trending.slice(0, 3);
    } catch {
      recommendations = [];
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8 md:px-6">
      <MoodFilter currentMood={mood} />
      <div className="mb-6">
        <SearchBar defaultValue={q} />
      </div>
      <h1 className="mb-4 text-xl font-semibold">{mood && !q ? "무드 추천 결과" : "검색 결과"}</h1>
      {results.length === 0 ? (
        <section className="space-y-3">
          <p className="text-[var(--text-secondary)]">혹시 이 영화를 찾으셨나요?</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {recommendations.map((movie, index) => (
              <MovieCard key={movie.id} movie={movie} index={index} />
            ))}
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {results.map((movie, index) => (
            <MovieCard key={movie.id} movie={movie} index={index} />
          ))}
        </div>
      )}
    </main>
  );
}
