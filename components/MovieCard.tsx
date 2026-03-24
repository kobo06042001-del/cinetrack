"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { TMDB_IMG } from "@/lib/tmdb-constants";
import type { TMDBMovieSummary } from "@/types/movie";

interface MovieCardProps {
  movie: TMDBMovieSummary;
  index?: number;
}

export default function MovieCard({ movie, index = 0 }: MovieCardProps) {
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);
  const posterUrl = movie.poster_path ? `${TMDB_IMG}/w342${movie.poster_path}` : null;
  const href = `/movie/${movie.id}`;
  const decoType = movie.id % 5;
  const isReleased = Boolean(movie.release_date) && new Date(movie.release_date) <= new Date();
  const year = movie.release_date ? movie.release_date.slice(0, 4) : "미정";

  return (
    <Link
      href={href}
      prefetch
      onMouseEnter={() => {
        router.prefetch(href);
      }}
      onClick={() => {
        setIsNavigating(true);
      }}
      className="group relative block overflow-hidden border border-[var(--bdr)] bg-[var(--sur)] transition duration-150 ease-[ease] hover:border-[var(--accent-2)]"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--bg)]">
        {decoType === 0 || decoType === 3 ? (
          <span className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[rgba(225,191,84,0.28)]" />
        ) : null}
        {decoType === 1 || decoType === 4 ? (
          <span className="absolute left-1/2 top-1/2 h-0 w-0 -translate-x-1/2 -translate-y-1/2 border-b-[130px] border-l-[80px] border-r-[80px] border-b-[rgba(204,76,62,0.22)] border-l-transparent border-r-transparent" />
        ) : null}
        {decoType === 2 ? (
          <span className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rotate-12 border border-[rgba(79,130,217,0.3)]" />
        ) : null}
        <p className="absolute left-3 top-2 font-bebas text-[72px] leading-none text-[var(--bdr)]">{(movie.id % 20) + 1}</p>
        {isReleased ? (
          <span className="absolute left-2 top-2 z-10 bg-[var(--blu)] px-2 py-1 text-[9px] tracking-[0.12em] text-white uppercase">
            상영중
          </span>
        ) : null}
        <span className="absolute right-2 top-2 z-10 bg-[var(--overlay)] px-2 py-1 text-[9px] tracking-[0.12em] text-[var(--accent-2)] uppercase">
          TMDB
        </span>
        {posterUrl ? (
          <Image
            src={posterUrl}
            alt={movie.title}
            fill
            className="object-cover opacity-90 transition duration-150 group-hover:opacity-100"
            sizes="(max-width: 768px) 50vw, 20vw"
            priority={index < 3}
          />
        ) : (
          <span className="absolute left-3 top-2 font-bebas text-[72px] leading-none text-[var(--bdr)]">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
        <span className="pointer-events-none absolute inset-0 border border-transparent group-hover:border-[var(--yel)]" />
      </div>
      <div className="border-t border-[var(--bdr)] bg-[var(--sur)] px-3 py-2">
        <h3 className="line-clamp-1 text-[11px] font-bold text-[var(--t1)]">{movie.title}</h3>
        <div className="mt-1 flex items-center justify-between">
          <p className="text-[9px] text-[var(--t2)]">{year}</p>
          <p className="font-bebas text-[14px] leading-none text-[var(--info)]">{movie.vote_average.toFixed(1)}</p>
        </div>
      </div>
      {isNavigating ? (
        <div className="absolute inset-0 z-10 animate-pulse bg-[var(--bg-elevated)]/70" aria-hidden />
      ) : null}
    </Link>
  );
}
