import FilterStrip from "@/components/FilterStrip";
import HomeHeroSection, { type HomeHeroData } from "@/components/HomeHeroSection";
import MoodFilter from "@/components/MoodFilter";
import SearchBar from "@/components/SearchBar";
import TrendMovieTile from "@/components/TrendMovieTile";
import { getOMDbRatings } from "@/lib/omdb";
import { getMovieCredits, getMovieDetails, getTrendingMovies, getWatchProviders } from "@/lib/tmdb";
import type { TMDBMovieSummary } from "@/types/movie";

interface HeroRatings {
  imdb: string | null;
  rottenTomatoes: string | null;
  metacritic: string | null;
}

interface TrendCreditsMeta {
  director: string | null;
  leads: string[];
}

function hasMeaningfulHeroData(data: HomeHeroData): boolean {
  const hasRatings =
    Boolean(data.heroRatings.imdb) ||
    Boolean(data.heroRatings.rottenTomatoes) ||
    Boolean(data.heroRatings.metacritic);
  const heroOtt = data.heroOTT;
  const hasOtt = heroOtt
    ? heroOtt.flatrate.length > 0 || heroOtt.rent.length > 0 || heroOtt.buy.length > 0
    : false;

  return hasRatings || hasOtt;
}

async function buildHeroData(candidate: TMDBMovieSummary | null): Promise<HomeHeroData> {
  const emptyRatings: HeroRatings = {
    imdb: null,
    rottenTomatoes: null,
    metacritic: null,
  };

  if (!candidate) {
    return {
      hero: null,
      heroDetails: null,
      heroOTT: null,
      heroRatings: emptyRatings,
    };
  }

  const [detailResult, ottResult] = await Promise.allSettled([getMovieDetails(candidate.id), getWatchProviders(candidate.id)]);
  const heroDetails = detailResult.status === "fulfilled" ? detailResult.value : null;
  const heroOTT = ottResult.status === "fulfilled" ? ottResult.value : null;

  let heroRatings: HeroRatings = emptyRatings;
  if (heroDetails?.imdb_id) {
    const omdbResult = await Promise.allSettled([getOMDbRatings(heroDetails.imdb_id)]);
    if (omdbResult[0].status === "fulfilled") {
      const omdb = omdbResult[0].value;
      heroRatings = {
        imdb: omdb?.imdb ?? null,
        rottenTomatoes: omdb?.rottenTomatoes ?? null,
        metacritic: omdb?.metacritic ?? null,
      };
    }
  }

  return {
    hero: candidate,
    heroDetails,
    heroOTT,
    heroRatings,
  };
}

export default async function Home() {

  let trending: TMDBMovieSummary[] = [];
  try {
    trending = await getTrendingMovies();
  } catch {
    // API 키가 없거나 외부 API 호출이 실패해도 홈 화면은 기본 UI로 렌더링한다.
  }

  const topTenTrending = trending.slice(0, 10);
  const trendCreditsEntries = await Promise.all(
    topTenTrending.map(async (movie) => {
      try {
        const credits = await getMovieCredits(movie.id, "ko-KR");
        const director =
          credits.crew.find((member) => member.job === "Director")?.name ??
          credits.crew.find((member) => member.department === "Directing")?.name ??
          null;
        const leads = credits.cast.slice(0, 2).map((member) => member.name);
        return [movie.id, { director, leads }] as [number, TrendCreditsMeta];
      } catch {
        return [movie.id, { director: null, leads: [] }] as [number, TrendCreditsMeta];
      }
    }),
  );
  const trendCreditsMap = new Map<number, TrendCreditsMeta>(trendCreditsEntries);

  const topData = await buildHeroData(trending[0] ?? null);
  let smartData = topData;

  if (trending.length > 0) {
    for (const candidate of trending.slice(0, 6)) {
      const candidateData = candidate.id === topData.hero?.id ? topData : await buildHeroData(candidate);
      if (hasMeaningfulHeroData(candidateData)) {
        smartData = candidateData;
        break;
      }
    }
  }

  return (
    <main className="min-h-screen pb-8">
      <SearchBar />
      <MoodFilter />
      <FilterStrip />

      <HomeHeroSection topData={topData} smartData={smartData} />

      <section className="mx-auto mt-0 w-full max-w-[980px] border-x border-[var(--bdr)] bg-[var(--bg)]">
        <div className="flex items-center justify-between border-b border-[var(--bdr)] px-4 py-3">
          <h2 className="text-[24px] font-bold text-[var(--t1)]">인기 영화</h2>
          <span className="text-[10px] tracking-[0.2em] text-[var(--t3)] uppercase">TOP 10</span>
        </div>
        <div className="grid grid-cols-2 gap-px bg-[var(--bdr)] md:grid-cols-5">
          {topTenTrending.map((movie, index) => (
            <TrendMovieTile
              key={movie.id}
              movie={movie}
              index={index}
              creditsMeta={trendCreditsMap.get(movie.id)}
            />
          ))}
        </div>
      </section>

      {trending.length === 0 ? (
        <section className="mx-auto mt-6 w-full max-w-[980px] border border-[var(--bdr)] bg-[var(--sur)] px-5 py-4">
          <p className="text-[12px] text-[var(--t2)]">
            트렌딩 데이터를 가져오지 못했습니다. API 키와 네트워크 상태를 확인해주세요.
          </p>
        </section>
      ) : null}
    </main>
  );
}
