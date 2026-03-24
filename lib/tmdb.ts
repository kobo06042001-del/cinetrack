import { getCache, setCache } from "@/lib/cache";
import { fetchWithTimeout } from "@/lib/fetchWithTimeout";
import { TMDB_BASE } from "@/lib/tmdb-constants";
import type {
  TMDBMovieCredits,
  TMDBMovieDetails,
  TMDBMovieReview,
  TMDBMovieSummary,
  TMDBPersonDetails,
  TMDBPersonMovieCredits,
  WatchProviders,
} from "@/types/movie";

const API_KEY = process.env.TMDB_API_KEY;
const BASE_URL = process.env.TMDB_BASE_URL ?? TMDB_BASE;

if (!process.env.TMDB_API_KEY) {
  console.warn("TMDB_API_KEY가 설정되지 않았습니다. .env.local을 확인하세요.");
}

interface TMDBListResponse {
  results: TMDBMovieSummary[];
}

interface TMDBVideo {
  key: string;
  site: string;
  type: string;
}

interface TMDBVideoResponse {
  results: TMDBVideo[];
}

interface TMDBKeywordResponse {
  keywords?: Array<{ id: number; name: string }>;
}

interface TMDBRegionProviders {
  flatrate?: WatchProviders["flatrate"];
  rent?: WatchProviders["rent"];
  buy?: WatchProviders["buy"];
  link?: string;
}

const WATCH_PROVIDER_REGION_PRIORITY = [
  { code: "KR", label: "대한민국" },
  { code: "US", label: "미국" },
  { code: "JP", label: "일본" },
  { code: "GB", label: "영국" },
];

async function tmdbFetch<T>(path: string, cacheSeconds = 60 * 60 * 24): Promise<T> {
  if (!API_KEY) {
    throw new Error("TMDB_API_KEY가 설정되지 않았습니다.");
  }

  const cacheKey = `tmdb:${path}`;
  const cached = await getCache<T>(cacheKey);
  if (cached) {
    return cached;
  }

  const url = `${BASE_URL}${path}${path.includes("?") ? "&" : "?"}api_key=${API_KEY}`;
  const res = await fetchWithTimeout(url, { next: { revalidate: cacheSeconds } });

  if (!res.ok) {
    throw new Error(`TMDB 요청 실패: ${res.status}`);
  }

  const data = (await res.json()) as T;
  await setCache(cacheKey, data, cacheSeconds);
  return data;
}

export async function searchMovies(query: string, language = "ko-KR"): Promise<TMDBMovieSummary[]> {
  const encodedQuery = encodeURIComponent(query);
  const data = await tmdbFetch<TMDBListResponse>(
    `/search/movie?query=${encodedQuery}&language=${language}&include_adult=false`,
  );
  return data.results ?? [];
}

export async function getTrendingMovies(language = "ko-KR"): Promise<TMDBMovieSummary[]> {
  const data = await tmdbFetch<TMDBListResponse>(`/trending/movie/week?language=${language}`);
  return data.results ?? [];
}

export async function getMovieDetails(movieId: number, language = "ko-KR"): Promise<TMDBMovieDetails> {
  return tmdbFetch<TMDBMovieDetails>(
    `/movie/${movieId}?language=${language}&append_to_response=credits,videos,release_dates`,
  );
}

export async function getMovieReleaseDateKR(movieId: number): Promise<string | null> {
  const data = await tmdbFetch<{
    results?: Array<{
      iso_3166_1: string;
      release_dates: Array<{ release_date: string }>;
    }>;
  }>(`/movie/${movieId}/release_dates`);

  const kr = data.results?.find((item) => item.iso_3166_1 === "KR");
  return kr?.release_dates?.[0]?.release_date ?? null;
}

export async function getWatchProviders(movieId: number): Promise<WatchProviders> {
  const data = await tmdbFetch<{
    results?: Record<string, TMDBRegionProviders>;
  }>(`/movie/${movieId}/watch/providers`);

  const resultMap = data.results ?? {};
  const selected =
    WATCH_PROVIDER_REGION_PRIORITY
      .map((region) => ({
        regionCode: region.code,
        regionLabel: region.label,
        providers: resultMap[region.code],
      }))
      .find((entry) => {
        const providers = entry.providers;
        if (!providers) {
          return false;
        }
        return Boolean(
          (providers.flatrate?.length ?? 0) > 0 ||
            (providers.rent?.length ?? 0) > 0 ||
            (providers.buy?.length ?? 0) > 0,
        );
      }) ??
    WATCH_PROVIDER_REGION_PRIORITY.map((region) => ({
      regionCode: region.code,
      regionLabel: region.label,
      providers: resultMap[region.code],
    }))[0];

  const selectedProviders = selected?.providers;
  return {
    flatrate: selectedProviders?.flatrate ?? [],
    rent: selectedProviders?.rent ?? [],
    buy: selectedProviders?.buy ?? [],
    link: selectedProviders?.link ?? null,
    region: selected?.regionCode ?? "KR",
    regionLabel: selected?.regionLabel ?? "대한민국",
    isFallback: (selected?.regionCode ?? "KR") !== "KR",
  };
}

export async function isMovieNowPlayingInKr(movieId: number): Promise<boolean> {
  for (let page = 1; page <= 5; page += 1) {
    const data = await tmdbFetch<TMDBListResponse>(
      `/movie/now_playing?language=ko-KR&region=KR&page=${page}`,
      60 * 60 * 6,
    );
    if ((data.results ?? []).some((movie) => movie.id === movieId)) {
      return true;
    }
    if ((data.results ?? []).length === 0) {
      break;
    }
  }
  return false;
}

export async function getYouTubeTrailerKey(movieId: number): Promise<string | null> {
  const data = await tmdbFetch<TMDBVideoResponse>(`/movie/${movieId}/videos?language=ko-KR`);
  const trailer = data.results.find((item) => item.type === "Trailer" && item.site === "YouTube");
  return trailer?.key ?? null;
}

export async function getSimilarMovies(
  movieId: number,
  language = "ko-KR",
): Promise<TMDBMovieSummary[]> {
  const data = await tmdbFetch<TMDBListResponse>(
    `/movie/${movieId}/similar?language=${language}&page=1`,
  );
  return data.results ?? [];
}

export async function getMovieCredits(
  movieId: number,
  language = "ko-KR",
): Promise<TMDBMovieCredits> {
  const data = await tmdbFetch<TMDBMovieCredits>(`/movie/${movieId}/credits?language=${language}`);
  return {
    cast: data.cast ?? [],
    crew: data.crew ?? [],
  };
}

export async function getMovieReviews(
  movieId: number,
  language = "en-US",
): Promise<TMDBMovieReview[]> {
  const data = await tmdbFetch<{ results: TMDBMovieReview[] }>(
    `/movie/${movieId}/reviews?language=${language}&page=1`,
  );
  return data.results ?? [];
}

export async function getMovieKeywords(movieId: number): Promise<string[]> {
  const data = await tmdbFetch<TMDBKeywordResponse>(`/movie/${movieId}/keywords`, 60 * 60 * 24);
  return (data.keywords ?? []).map((item) => item.name).filter((name) => name.length > 0);
}

export async function discoverMovies(params: {
  language?: string;
  with_genres?: string;
  with_keywords?: string;
  sort_by?: string;
  page?: number;
  region?: string;
  releaseDateLte?: string;
  releaseDateGte?: string;
  voteCountGte?: number;
}): Promise<TMDBMovieSummary[]> {
  const query = new URLSearchParams();
  query.set("language", params.language ?? "ko-KR");
  query.set("include_adult", "false");
  query.set("page", String(params.page ?? 1));
  if (params.with_genres) {
    query.set("with_genres", params.with_genres);
  }
  if (params.with_keywords) {
    query.set("with_keywords", params.with_keywords);
  }
  if (params.sort_by) {
    query.set("sort_by", params.sort_by);
  }
  if (params.region) {
    query.set("region", params.region);
  }
  if (params.releaseDateLte) {
    query.set("primary_release_date.lte", params.releaseDateLte);
  }
  if (params.releaseDateGte) {
    query.set("primary_release_date.gte", params.releaseDateGte);
  }
  if (typeof params.voteCountGte === "number" && Number.isFinite(params.voteCountGte)) {
    query.set("vote_count.gte", String(Math.max(0, Math.floor(params.voteCountGte))));
  }

  const data = await tmdbFetch<TMDBListResponse>(`/discover/movie?${query.toString()}`, 60 * 60 * 12);
  return data.results ?? [];
}

export async function getPersonDetails(personId: number, language = "ko-KR"): Promise<TMDBPersonDetails> {
  return tmdbFetch<TMDBPersonDetails>(`/person/${personId}?language=${language}`, 60 * 60 * 24);
}

export async function getPersonMovieCredits(
  personId: number,
  language = "ko-KR",
): Promise<TMDBPersonMovieCredits> {
  const data = await tmdbFetch<TMDBPersonMovieCredits>(
    `/person/${personId}/movie_credits?language=${language}`,
    60 * 60 * 24,
  );
  return {
    cast: data.cast ?? [],
    crew: data.crew ?? [],
  };
}

export async function getTrending(): Promise<TMDBMovieSummary[]> {
  return getTrendingMovies("ko-KR");
}

export async function getMovieDetail(id: string): Promise<TMDBMovieDetails> {
  const numericId = Number.parseInt(id, 10);
  if (!Number.isFinite(numericId)) {
    throw new Error("유효하지 않은 영화 ID입니다.");
  }
  return getMovieDetails(numericId, "ko-KR");
}

export async function getSimilar(id: string): Promise<TMDBMovieSummary[]> {
  const numericId = Number.parseInt(id, 10);
  if (!Number.isFinite(numericId)) {
    return [];
  }
  const movies = await getSimilarMovies(numericId, "ko-KR");
  return movies.slice(0, 6);
}
