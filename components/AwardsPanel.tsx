"use client";

import { useEffect, useState } from "react";

import { fetchWithRetry } from "@/lib/fetchWithTimeout";
import type { MajorAwards } from "@/types/movie";

interface AwardsPanelProps {
  movieId: number;
}

const EMPTY_AWARDS: MajorAwards = {
  academy: null,
  cannes: null,
  venice: null,
  berlinale: null,
  goldenGlobe: null,
  bafta: null,
  criticsChoice: null,
  rawAwards: null,
};

function AwardRow({
  label,
  icon,
  value,
}: {
  label: string;
  icon: string;
  value: string | null;
}) {
  return (
    <div className="border border-[var(--bdr)] bg-[var(--sur2)] px-3 py-2">
      <p className="flex items-center gap-2 text-[9px] tracking-[0.15em] text-[var(--t3)] uppercase">
        <span className="text-base" aria-hidden="true">
          {icon}
        </span>
        {label}
      </p>
      <p className="mt-1 text-[13px] text-[var(--t1)]">{value ?? "수상 정보 없음"}</p>
    </div>
  );
}

export default function AwardsPanel({ movieId }: AwardsPanelProps) {
  const [awards, setAwards] = useState<MajorAwards>(EMPTY_AWARDS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        setLoading(true);
        const res = await fetchWithRetry(`/api/awards/${movieId}`, {}, { retries: 1 });
        if (!res.ok) {
          throw new Error("시상 정보를 불러오지 못했습니다.");
        }
        const data = (await res.json()) as MajorAwards;
        if (mounted) {
          setAwards(data);
        }
      } catch {
        if (mounted) {
          setAwards(EMPTY_AWARDS);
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

  const rows = [
    { label: "Academy Awards / Oscars", icon: "🏆", value: awards.academy },
    { label: "Festival de Cannes", icon: "🌴", value: awards.cannes },
    { label: "Venice Film Festival", icon: "🦁", value: awards.venice },
    { label: "Berlinale", icon: "🐻", value: awards.berlinale },
    { label: "Golden Globe Awards", icon: "🌐", value: awards.goldenGlobe },
    { label: "BAFTA", icon: "🎭", value: awards.bafta },
    { label: "Critics Choice Awards", icon: "📝", value: awards.criticsChoice },
  ];

  return (
    <section className="border border-[var(--bdr)] bg-[var(--sur)] p-4">
      <h2 className="mb-3 text-[10px] tracking-[0.3em] text-[var(--t1)] uppercase">주요 시상 경력</h2>
      {loading ? (
        <p className="text-sm text-[var(--t2)]">시상 경력을 불러오는 중...</p>
      ) : (
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => (
            <AwardRow
              key={row.label}
              label={row.label}
              icon={row.icon}
              value={row.value}
            />
          ))}
        </div>
      )}
    </section>
  );
}
