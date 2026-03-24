import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import AwardsPanel from "@/components/AwardsPanel";
import CastCrew from "@/components/CastCrew";
import FilmingLocationMap from "@/components/FilmingLocationMap";
import OTTBadges from "@/components/OTTBadges";
import RatingsPanel from "@/components/RatingsPanel";
import ReviewSummary from "@/components/ReviewSummary";
import SimilarMovies from "@/components/SimilarMovies";
import TheaterInfo from "@/components/TheaterInfo";
import TrailerModal from "@/components/TrailerModal";
import WatchlistButton from "@/components/WatchlistButton";
import { getMovieDetails } from "@/lib/tmdb";

interface MovieDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: MovieDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const movieId = Number.parseInt(id, 10);

  if (!Number.isFinite(movieId)) {
    return {
      title: "영화 상세 | CineTrack",
      description: "영화 상세 정보를 확인하세요.",
    };
  }

  try {
    const movie = await getMovieDetails(movieId);
    const title = `${movie.title} | CineTrack`;
    const description = movie.overview || "영화 상세 정보를 확인하세요.";
    const imageUrl = movie.backdrop_path
      ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`
      : movie.poster_path
        ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
        : undefined;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        images: imageUrl ? [{ url: imageUrl }] : undefined,
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: imageUrl ? [imageUrl] : undefined,
      },
    };
  } catch {
    return {
      title: "영화 상세 | CineTrack",
      description: "영화 상세 정보를 확인하세요.",
    };
  }
}

export default async function MovieDetailPage({ params }: MovieDetailPageProps) {
  const { id } = await params;
  const movieId = Number.parseInt(id, 10);

  if (!Number.isFinite(movieId)) {
    notFound();
  }

  let movie: Awaited<ReturnType<typeof getMovieDetails>> | null = null;
  try {
    movie = await getMovieDetails(movieId);
  } catch {
    notFound();
  }

  if (!movie) {
    notFound();
  }

  const posterUrl = movie.poster_path
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : "/placeholder-poster.svg";

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl space-y-6 px-4 py-8 md:px-6">
      <section className="grid gap-6 md:grid-cols-[280px_1fr]">
        <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-surface)]">
          <Image
            src={posterUrl}
            alt={movie.title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 300px"
            priority
          />
        </div>

        <div className="space-y-4">
          <p className="text-sm text-[var(--accent-2)]">{movie.release_date || "개봉일 미정"}</p>
          <h1 className="text-balance break-keep text-3xl font-bold">{movie.title}</h1>
          {movie.tagline ? (
            <p className="break-keep text-[var(--text-secondary)]">{movie.tagline}</p>
          ) : null}
          <p className="break-keep text-sm text-[var(--text-secondary)]">
            {movie.overview || "줄거리 정보가 없습니다."}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <TrailerModal movieId={movieId} />
            <WatchlistButton
              movie={{
                id: movie.id,
                title: movie.title,
                posterPath: movie.poster_path,
                releaseDate: movie.release_date,
              }}
            />
          </div>
        </div>
      </section>

      <RatingsPanel movieId={movieId} />
      <AwardsPanel movieId={movieId} />
      <OTTBadges movieId={movieId} />
      <TheaterInfo movieId={movieId} movie={movie} />
      <CastCrew movieId={movieId} />
      <ReviewSummary movieId={movieId} />
      <FilmingLocationMap movieId={movieId} />
      <SimilarMovies movieId={movieId} />
    </main>
  );
}
