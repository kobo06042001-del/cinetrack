"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";

import RatingsRadarChart from "@/components/RadarChart";
import { fetchWithRetry, isAbortError } from "@/lib/fetchWithTimeout";
import type { UnifiedRatings } from "@/types/movie";

interface RatingsPanelProps {
  movieId: number;
}

interface RatingItem {
  key: "tmdb" | "imdb" | "rt" | "mc";
  label: string;
  value: string | null;
  max: number;
  tone: "ten-scale" | "rt-scale" | "meta-scale";
  logoSrc: string;
  logoAlt: string;
}

const EMPTY_RATINGS: UnifiedRatings = {
  tmdb: null,
  tmdbVotes: null,
  imdb: null,
  rottenTomatoes: null,
  metacritic: null,
  imdbVotes: null,
};

function displayScore(score: string | null, max: number): string {
  if (!score) {
    return "N/A";
  }
  if (score.includes("%")) {
    return score;
  }
  const parsed = Number.parseFloat(score);
  if (!Number.isFinite(parsed)) {
    return "N/A";
  }
  if (max === 10) {
    return `${parsed.toFixed(1)} / 10`;
  }
  return `${Math.round(parsed)} / 100`;
}

function barWidth(score: string | null, max: number): string {
  if (!score || score === "N/A") {
    return "0%";
  }
  const numeric = Number.parseFloat(score.replace("%", ""));
  if (!Number.isFinite(numeric)) {
    return "0%";
  }
  if (score.includes("%")) {
    return `${Math.min(100, numeric)}%`;
  }
  return `${Math.min(100, (numeric / max) * 100)}%`;
}

function colorByRule(value: string | null, tone: RatingItem["tone"]): string {
  const score = value ? Number.parseFloat(value.replace("%", "")) : Number.NaN;
  if (!Number.isFinite(score)) {
    return "var(--t3)";
  }
  if (tone === "ten-scale") {
    if (score >= 7) return "#e8c547";
    if (score >= 5) return "#888888";
    return "#c0392b";
  }
  if (tone === "rt-scale") {
    if (score >= 75) return "#27ae60";
    if (score >= 50) return "#e8c547";
    return "#c0392b";
  }
  if (score >= 61) return "#27ae60";
  if (score >= 40) return "#e8c547";
  return "#c0392b";
}

function ScoreDisplay({
  itemKey,
  value,
  label,
  max,
  tone,
  logoSrc,
  logoAlt,
}: {
  itemKey: RatingItem["key"];
  value: string | null;
  label: string;
  max: number;
  tone: RatingItem["tone"];
  logoSrc: string;
  logoAlt: string;
}) {
  const color = colorByRule(value, tone);
  return (
    <div className="score-cell">
      <div className="mb-1 flex items-center justify-between text-[10px] tracking-[0.2em]">
        <span className="flex items-center gap-2 text-[var(--t2)] uppercase">
          <Image
            src={logoSrc}
            alt={logoAlt}
            width={18}
            height={18}
            className={itemKey === "imdb" ? "h-[18px] w-[26px] object-cover" : "h-[18px] w-[18px] object-cover"}
          />
          {label}
        </span>
        <span style={{ color }}>{displayScore(value, max)}</span>
      </div>
      {value ? (
        <div className="h-px overflow-hidden bg-[var(--bdr)]">
          <div
            className="h-px transition-all duration-700"
            style={{
              width: barWidth(value, max),
              background: color,
            }}
          />
        </div>
      ) : (
        <div className="text-[24px]" style={{ color: "var(--t3)" }}>
          N/A
        </div>
      )}
    </div>
  );
}

export default function RatingsPanel({ movieId }: RatingsPanelProps) {
  const [ratings, setRatings] = useState<UnifiedRatings>(EMPTY_RATINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetchWithRetry(`/api/ratings/${movieId}`, {}, { retries: 1 });
        if (!res.ok) {
          throw new Error("평점 정보를 불러오지 못했습니다.");
        }
        const data = (await res.json()) as UnifiedRatings;
        if (mounted) {
          setRatings(data);
        }
      } catch (fetchError) {
        if (mounted) {
          const message = isAbortError(fetchError)
            ? "정보를 불러올 수 없습니다."
            : fetchError instanceof Error
              ? fetchError.message
              : "정보를 불러올 수 없습니다.";
          setError(message);
          setRatings(EMPTY_RATINGS);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void run();
    return () => {
      mounted = false;
    };
  }, [movieId]);

  const ratingItems = useMemo<RatingItem[]>(
    () => [
      {
        key: "tmdb",
        label: "TMDB (10점)",
        value: ratings.tmdb,
        max: 10,
        tone: "ten-scale",
        logoSrc: "/logos/tmdb.svg",
        logoAlt: "TMDB 로고",
      },
      {
        key: "imdb",
        label: "IMDb (10점)",
        value: ratings.imdb,
        max: 10,
        tone: "ten-scale",
        logoSrc: "/logos/imdb.svg",
        logoAlt: "IMDb 로고",
      },
      {
        key: "rt",
        label: "Rotten Tomatoes (%)",
        value: ratings.rottenTomatoes,
        max: 100,
        tone: "rt-scale",
        logoSrc: "/logos/rottentomatoes.svg",
        logoAlt: "Rotten Tomatoes 로고",
      },
      {
        key: "mc",
        label: "Metacritic (100점)",
        value: ratings.metacritic,
        max: 100,
        tone: "meta-scale",
        logoSrc: "/logos/metacritic.svg",
        logoAlt: "Metacritic 로고",
      },
    ],
    [ratings],
  );

  if (loading) {
    return <section className="border border-[var(--bdr)] bg-[var(--sur)] p-4">평점 로딩 중...</section>;
  }

  return (
    <section className="border border-[var(--bdr)] bg-[var(--sur)] p-4">
      <h2 className="mb-4 text-[10px] tracking-[0.3em] text-[var(--t1)] uppercase">통합 평점</h2>
      {error ? <p className="mb-3 text-sm text-[var(--t2)]">{error}</p> : null}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          {ratingItems.map((item) => (
            <ScoreDisplay
              key={item.label}
              itemKey={item.key}
              value={item.value}
              label={item.label}
              max={item.max}
              tone={item.tone}
              logoSrc={item.logoSrc}
              logoAlt={item.logoAlt}
            />
          ))}
        </div>
        <RatingsRadarChart ratings={ratings} />
      </div>
    </section>
  );
}
