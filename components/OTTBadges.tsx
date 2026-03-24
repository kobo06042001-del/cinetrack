"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { fetchWithRetry, isAbortError } from "@/lib/fetchWithTimeout";
import type { Provider, WatchProviders } from "@/types/movie";

interface OTTBadgesProps {
  movieId: number;
}

function Badge({ label, color }: { label: string; color: string }) {
  return <span className={`border px-2 py-1 text-[9px] tracking-[0.15em] uppercase ${color}`}>{label}</span>;
}

function ProviderRow({
  title,
  providers,
  badge,
}: {
  title: string;
  providers: Provider[];
  badge: ReactNode;
}) {
  if (!providers.length) {
    return null;
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm text-[var(--text-secondary)]">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {providers.map((provider) => (
          <div key={`${title}-${provider.provider_id}`} className="flex items-center gap-2 rounded-sm border border-[var(--bdr)] bg-[var(--sur2)] px-2 py-1">
            {provider.logo_path ? (
              <Image
                src={`https://image.tmdb.org/t/p/w45${provider.logo_path}`}
                alt={provider.provider_name}
                width={20}
                height={20}
                className="rounded"
              />
            ) : null}
            <span className="text-sm">{provider.provider_name}</span>
            {badge}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function OTTBadges({ movieId }: OTTBadgesProps) {
  const [data, setData] = useState<WatchProviders | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetchWithRetry(`/api/ott/${movieId}`, {}, { retries: 1 });
        if (!res.ok) {
          throw new Error("정보를 불러올 수 없습니다.");
        }
        const json = (await res.json()) as WatchProviders;
        if (mounted) {
          setData(json);
        }
      } catch (fetchError) {
        if (mounted) {
          setData({
            flatrate: [],
            rent: [],
            buy: [],
            link: null,
            region: "KR",
            regionLabel: "대한민국",
            isFallback: false,
          });
          setError(
            isAbortError(fetchError)
              ? "정보를 불러올 수 없습니다."
              : fetchError instanceof Error
                ? fetchError.message
                : "정보를 불러올 수 없습니다.",
          );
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

  return (
    <section className="border-y border-[var(--bdr)] bg-[var(--sur)] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[9px] tracking-[0.3em] text-[var(--t2)] uppercase">시청 가능</h2>
        {data?.link ? (
          <a className="text-sm text-[var(--accent-2)] underline" href={data.link} target="_blank" rel="noreferrer">
            JustWatch 열기
          </a>
        ) : null}
      </div>
      {data ? (
        <p className="mb-3 text-xs text-[var(--text-secondary)]">
          기준 지역: {data.regionLabel}
          {data.isFallback ? " (국내 정보가 없어 해외 데이터를 표시합니다)" : ""}
        </p>
      ) : null}

      {!data ? (
        <p className="text-sm text-[var(--text-secondary)]">
          {loading ? "OTT 정보를 불러오는 중..." : "표시 가능한 OTT 정보가 없습니다."}
        </p>
      ) : (
        <div className="space-y-4">
          {error ? <p className="text-sm text-[var(--text-secondary)]">{error}</p> : null}
          <ProviderRow
            title="구독형"
            providers={data.flatrate}
            badge={<Badge label="무료" color="border-[var(--info)] text-[var(--info)]" />}
          />
          <ProviderRow
            title="렌탈"
            providers={data.rent}
            badge={<Badge label="유료" color="border-[var(--bdr)] text-[var(--t2)]" />}
          />
          <ProviderRow
            title="구매"
            providers={data.buy}
            badge={<Badge label="구매" color="border-[var(--bdr)] text-[var(--t2)]" />}
          />
          {!data.flatrate.length && !data.rent.length && !data.buy.length ? (
            <p className="text-sm text-[var(--text-secondary)]">표시 가능한 OTT 정보가 없습니다.</p>
          ) : null}
        </div>
      )}
    </section>
  );
}
