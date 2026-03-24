import { getMovieCredits, getMovieDetails, getMovieReviews, getTrendingMovies } from "@/lib/tmdb";
import type { TMDBMovieSummary } from "@/types/movie";

export type QuizType = "POSTER_BLUR" | "DIALOGUE" | "SILHOUETTE";

export interface DailyQuizPublic {
  dateKey: string;
  quizType: QuizType;
  hints: string[];
  blurLevel: number;
  options: Array<{ id: number; title: string }>;
}

export interface DailyQuizInternal extends DailyQuizPublic {
  answer: {
    movieId: number;
    title: string;
    posterPath: string | null;
  };
}

function dateKey(): string {
  return new Date().toISOString().split("T")[0];
}

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) % 2147483647;
  }
  return hash;
}

function seededPick<T>(items: T[], seed: number): T {
  const index = Math.abs(seed) % items.length;
  return items[index];
}

function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let currentSeed = seed;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    currentSeed = (currentSeed * 48271) % 2147483647;
    const j = currentSeed % (i + 1);
    const temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
  }
  return arr;
}

function pickDistractors(
  pool: TMDBMovieSummary[],
  answer: TMDBMovieSummary,
  seed: number,
): Array<{ id: number; title: string }> {
  const candidates = pool.filter((movie) => movie.id !== answer.id).slice(0, 12);
  const shuffled = seededShuffle(candidates, seed).slice(0, 3);
  const options = seededShuffle(
    [
      { id: answer.id, title: answer.title },
      ...shuffled.map((movie) => ({ id: movie.id, title: movie.title })),
    ],
    seed + 17,
  );
  return options;
}

export async function buildTodayQuiz(): Promise<DailyQuizInternal> {
  const today = dateKey();
  const seed = hashSeed(today);
  const trending = await getTrendingMovies("ko-KR");
  const top20 = trending.slice(0, 20);
  if (top20.length === 0) {
    throw new Error("퀴즈용 트렌딩 데이터를 찾을 수 없습니다.");
  }

  const answerMovie = seededPick(top20, seed);
  const types: QuizType[] = ["POSTER_BLUR", "DIALOGUE", "SILHOUETTE"];
  const quizType = seededPick(types, seed + 7);

  const [details, credits, reviews] = await Promise.all([
    getMovieDetails(answerMovie.id),
    getMovieCredits(answerMovie.id),
    getMovieReviews(answerMovie.id, "en-US"),
  ]);

  const director = credits.crew.find((crew) => crew.job === "Director")?.name ?? "정보 없음";
  const leadActor = credits.cast[0]?.name ?? "정보 없음";
  const releaseYear = details.release_date?.slice(0, 4) || "미정";
  const genreText = details.genres.map((genre) => genre.name).slice(0, 2).join(", ") || "장르 정보 없음";

  const hints: string[] = [];
  if (quizType === "DIALOGUE") {
    const snippets = reviews
      .map((review) => review.content.replace(/\s+/g, " ").trim())
      .filter((content) => content.length > 0)
      .slice(0, 2)
      .map((content) => (content.length > 90 ? `${content.slice(0, 90)}...` : content));
    hints.push(...snippets);
  }
  if (quizType === "SILHOUETTE") {
    hints.push(`주연 배우 실루엣 힌트: ${leadActor}`);
  }
  hints.push(`1차 힌트: ${releaseYear}년 개봉 · ${genreText}`);
  hints.push(`2차 힌트: 감독 ${director}`);
  hints.push(`3차 힌트: 주연 배우 ${leadActor}`);

  return {
    dateKey: today,
    quizType,
    hints: hints.slice(0, 3),
    blurLevel: quizType === "POSTER_BLUR" ? 18 : 0,
    options: pickDistractors(top20, answerMovie, seed),
    answer: {
      movieId: answerMovie.id,
      title: answerMovie.title,
      posterPath: answerMovie.poster_path,
    },
  };
}

export function scoreByHints(hintsUsed: number): number {
  if (hintsUsed <= 0) return 100;
  if (hintsUsed === 1) return 70;
  if (hintsUsed === 2) return 40;
  return 10;
}

export function secondsUntilNextMidnight(): number {
  const now = new Date();
  const next = new Date(now);
  next.setUTCHours(24, 0, 0, 0);
  return Math.max(60, Math.floor((next.getTime() - now.getTime()) / 1000));
}
