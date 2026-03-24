"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { TMDB_IMG } from "@/lib/tmdb-constants";
import type { TMDBMovieDetails, TMDBMovieSummary, WatchProviders } from "@/types/movie";

type HeroMode = "top" | "smart";

interface HeroRatings {
  imdb: string | null;
  rottenTomatoes: string | null;
  metacritic: string | null;
}

export interface HomeHeroData {
  hero: TMDBMovieSummary | null;
  heroDetails: TMDBMovieDetails | null;
  heroOTT: WatchProviders | null;
  heroRatings: HeroRatings;
}

interface HomeHeroSectionProps {
  topData: HomeHeroData;
  smartData: HomeHeroData;
}

const HERO_MODE_STORAGE_KEY = "cinetrack:hero-mode";

function parseScore(score: string | number | null): number | null {
  if (score === null) {
    return null;
  }

  const parsed = Number.parseFloat(String(score).replace("%", ""));
  return Number.isFinite(parsed) ? parsed : null;
}

export default function HomeHeroSection({ topData, smartData }: HomeHeroSectionProps) {
  const [heroMode, setHeroMode] = useState<HeroMode>(() => {
    if (typeof window === "undefined") {
      return "smart";
    }

    try {
      const stored = window.localStorage.getItem(HERO_MODE_STORAGE_KEY);
      return stored === "top" || stored === "smart" ? stored : "smart";
    } catch {
      return "smart";
    }
  });

  const activeData = heroMode === "top" ? topData : smartData;
  const hero = activeData.hero;
  const heroDetails = activeData.heroDetails;
  const heroOTT = activeData.heroOTT;
  const heroRatings = activeData.heroRatings;

  const ratingCells = useMemo(
    () => [
      { label: "IMDB", value: parseScore(heroRatings.imdb), max: 10, deco: "triangle-red" },
      { label: "ROTTEN TOMATOES", value: parseScore(heroRatings.rottenTomatoes), max: 100, deco: "square-yel" },
      { label: "METACRITIC", value: parseScore(heroRatings.metacritic), max: 100, deco: "circle-blu" },
      { label: "TMDB", value: hero?.vote_average ?? null, max: 10, deco: "circle-blu" },
    ],
    [hero, heroRatings.imdb, heroRatings.metacritic, heroRatings.rottenTomatoes],
  );

  const onSelectMode = (mode: HeroMode) => {
    setHeroMode(mode);
    try {
      localStorage.setItem(HERO_MODE_STORAGE_KEY, mode);
    } catch {
      // localStorage 저장 실패 시에도 UI 동작은 유지한다.
    }
  };

  return (
    <>
      <section
        className="mx-auto mt-0 w-full max-w-[1040px] border-x border-[var(--bdr)]"
        style={{
          backgroundImage: hero?.backdrop_path
            ? `linear-gradient(to right, rgba(14,22,36,0.94) 45%, rgba(14,22,36,0.64) 100%), url(${TMDB_IMG}/w1280${hero.backdrop_path})`
            : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="grid grid-cols-1 md:grid-cols-[1.35fr_1fr]">
          <div className="relative border-r border-[var(--bdr)] bg-[var(--sur)]/96 px-6 py-8">
            <div
              className="absolute bottom-0 left-0 h-0 w-0 border-b-[120px] border-r-[120px] border-b-[rgba(204,76,62,0.12)] border-r-transparent"
            />
            <p className="mb-3 text-[9px] tracking-[0.5em] text-[var(--yel)] uppercase opacity-80">
              NOW TRENDING #1
            </p>
            <div className="mb-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectMode("top")}
                className={`border px-2 py-1 text-[9px] tracking-[0.2em] uppercase ${
                  heroMode === "top"
                    ? "border-[var(--yel)] bg-[var(--yel)] text-[var(--bg)]"
                    : "border-[var(--bdr)] bg-[var(--sur2)]/60 text-[var(--t2)] hover:text-[var(--t1)]"
                }`}
              >
                TOP1 고정
              </button>
              <button
                type="button"
                onClick={() => onSelectMode("smart")}
                className={`border px-2 py-1 text-[9px] tracking-[0.2em] uppercase ${
                  heroMode === "smart"
                    ? "border-[var(--yel)] bg-[var(--yel)] text-[var(--bg)]"
                    : "border-[var(--bdr)] bg-[var(--sur2)]/60 text-[var(--t2)] hover:text-[var(--t1)]"
                }`}
              >
                데이터 우선
              </button>
            </div>
            <h1 className="font-bebas text-balance break-keep text-[56px] leading-none text-[var(--t1)] md:text-[64px]">
              {hero?.title ?? "CINETRACK"}
              <em className="not-italic text-[var(--red)]">.</em>
            </h1>
            <p className="mt-2 text-[10px] tracking-[0.2em] text-[var(--t2)] uppercase">
              {hero?.release_date || "DATE UNKNOWN"} · {heroDetails?.runtime ? `${heroDetails.runtime} MIN` : "RUNTIME N/A"}
            </p>
            <p className="mt-4 max-w-xl text-[13px] leading-[1.75] text-[var(--t2)]">
              {hero?.overview || "TMDB + OMDb 통합 기반으로 평점과 OTT 정보를 빠르게 확인할 수 있습니다."}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href={hero ? `/movie/${hero.id}` : "/search"} className="bg-[var(--yel)] px-4 py-2 text-[9px] tracking-[0.3em] text-[var(--bg)] uppercase hover:brightness-110">
                TRAILER
              </Link>
              <Link href="/watchlist" className="border border-[var(--bdr)] bg-[var(--sur2)]/70 px-4 py-2 text-[9px] tracking-[0.3em] text-[var(--t2)] uppercase hover:border-[var(--accent-2)] hover:text-[var(--t1)]">
                WISHLIST
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-px bg-[var(--bdr)]">
            {ratingCells.map((cell, index) => {
              const valueText = cell.value === null ? "--" : cell.max === 10 ? cell.value.toFixed(1) : `${Math.round(cell.value)}`;
              const fill = cell.value === null ? 0 : Math.min(100, (cell.value / cell.max) * 100);
              return (
                <div key={`${cell.label}-${index}`} className="relative bg-[var(--sur)]/98 px-6 pb-5 pt-7">
                  {cell.deco === "circle-blu" ? (
                    <span className="absolute bottom-4 right-4 h-3 w-3 rounded-full bg-[var(--blu)]/40" />
                  ) : null}
                  {cell.deco === "triangle-red" ? (
                    <span className="absolute bottom-4 right-4 h-0 w-0 border-b-[12px] border-l-[7px] border-r-[7px] border-b-[var(--red)]/50 border-l-transparent border-r-transparent" />
                  ) : null}
                  {cell.deco === "square-yel" ? (
                    <span className="absolute bottom-4 right-4 h-3 w-3 bg-[var(--yel)]/45" />
                  ) : null}
                  <p className="text-[9px] tracking-[0.3em] text-[var(--t1)] uppercase font-bold">{cell.label}</p>
                  <p className="font-bebas text-[50px] leading-none text-[var(--info)]">{valueText}</p>
                  <div className="mt-3 h-px w-full bg-[var(--bdr)]">
                    <div className="h-px bg-[var(--info)]" style={{ width: `${fill}%` }} />
                  </div>
                  <p className="mt-2 text-[9px] text-[var(--t2)]">VOTES</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[980px] border-x border-y border-[var(--bdr)] bg-[var(--sur)]/95 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 text-[9px] tracking-[0.3em] text-[var(--t2)] uppercase">시청 가능</span>
          {(heroOTT?.flatrate ?? []).slice(0, 4).map((provider) => (
            <span key={`free-${provider.provider_id}`} className="border border-[var(--info)] px-2 py-1 text-[9px] text-[var(--info)] uppercase">
              {provider.provider_name}
            </span>
          ))}
          {(heroOTT?.rent ?? []).slice(0, 3).map((provider) => (
            <span key={`rent-${provider.provider_id}`} className="border border-[var(--bdr)] px-2 py-1 text-[9px] text-[var(--t2)] uppercase">
              {provider.provider_name}
            </span>
          ))}
          {(heroOTT?.buy ?? []).slice(0, 3).map((provider) => (
            <span key={`buy-${provider.provider_id}`} className="border border-[var(--bdr)] px-2 py-1 text-[9px] text-[var(--t2)] uppercase">
              {provider.provider_name}
            </span>
          ))}
          {!heroOTT || (!heroOTT.flatrate.length && !heroOTT.rent.length && !heroOTT.buy.length) ? (
            <span className="border border-[var(--bdr)] px-2 py-1 text-[9px] text-[var(--t2)] uppercase">정보 없음</span>
          ) : null}
        </div>
      </section>
    </>
  );
}
