"use client";

import { useEffect, useState } from "react";

import { fetchWithRetry, isAbortError } from "@/lib/fetchWithTimeout";
import type { TMDBMovieReview } from "@/types/movie";

interface ReviewSummaryProps {
  movieId: number;
}

export default function ReviewSummary({ movieId }: ReviewSummaryProps) {
  const [reviews, setReviews] = useState<TMDBMovieReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetchWithRetry(`/api/reviews/${movieId}`, {}, { retries: 1 });
        if (!res.ok) {
          throw new Error("정보를 불러올 수 없습니다.");
        }
        const data = (await res.json()) as { results: TMDBMovieReview[] };
        if (mounted) {
          setReviews(data.results ?? []);
        }
      } catch (fetchError) {
        if (mounted) {
          setReviews([]);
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

  if (!loading && !error && reviews.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
      <h2 className="text-lg font-semibold">리뷰 요약</h2>
      {loading ? (
        <p className="text-sm text-[var(--text-secondary)]">리뷰 정보를 불러오는 중...</p>
      ) : error ? (
        <p className="text-sm text-[var(--text-secondary)]">{error}</p>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <article key={review.id} className="space-y-2 rounded-md bg-[var(--bg-elevated)] p-3">
              <div className="flex items-center justify-between text-sm">
                <p className="font-medium">{review.author}</p>
                <p className="text-[var(--text-secondary)]">
                  {new Date(review.created_at).toLocaleDateString("ko-KR")}
                </p>
              </div>
              <p className="line-clamp-4 text-sm text-[var(--text-secondary)]">{review.content}</p>
              <a
                href={review.url}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-[var(--accent-2)] underline"
              >
                원문 보기
              </a>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
