"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { TMDB_IMG } from "@/lib/tmdb-constants";
import type { TMDBMovieSummary } from "@/types/movie";

interface TrendMovieTileProps {
  movie: TMDBMovieSummary;
  index: number;
  creditsMeta?: {
    director: string | null;
    leads: string[];
  };
}

export default function TrendMovieTile({ movie, index, creditsMeta }: TrendMovieTileProps) {
  const router = useRouter();
  const rank = String(index + 1).padStart(2, "0");
  const year = movie.release_date ? movie.release_date.slice(0, 4) : "----";
  const directorText = creditsMeta?.director ?? "정보 없음";
  const leadsText = creditsMeta?.leads.length ? creditsMeta.leads.join(", ") : "정보 없음";

  return (
    <Link
      href={`/movie/${movie.id}`}
      prefetch
      onMouseEnter={() => router.prefetch(`/movie/${movie.id}`)}
      className="group block border border-transparent bg-[var(--sur)] hover:border-[var(--accent-2)] hover:bg-[var(--sur2)]"
    >
      <div className="relative h-[200px] overflow-hidden bg-[linear-gradient(90deg,#101a2c_0%,#16243b_100%)]">
        {movie.poster_path ? (
          <Image
            src={`${TMDB_IMG}/w342${movie.poster_path}`}
            alt={movie.title}
            fill
            sizes="(max-width: 768px) 50vw, 20vw"
            className="object-cover opacity-88"
            priority={index < 3}
          />
        ) : (
          <span className="absolute left-5 top-8 font-bebas text-[72px] leading-none text-[var(--bdr)]">
            {rank}
          </span>
        )}
      </div>
      <div className="border-t border-[var(--bdr)] px-3 py-2">
        <p className="line-clamp-1 text-[11px] font-bold text-[var(--t1)]">{movie.title}</p>
        <div className="mt-1">
          <span className="text-[9px] text-[var(--t2)]">{year}</span>
        </div>
        <p className="mt-1 line-clamp-1 text-[10px] text-[var(--t2)]">감독: {directorText}</p>
        <p className="line-clamp-1 text-[10px] text-[var(--t2)]">주연: {leadsText}</p>
        <p className="sr-only">랭킹 {rank}</p>
      </div>
      {!movie.poster_path ? (
        <div className="border-t border-[var(--bdr)] px-3 py-1">
          <span className="text-[9px] text-[var(--t3)]">랭킹 {rank}</span>
        </div>
      ) : null}
    </Link>
  );
}
