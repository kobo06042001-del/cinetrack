"use client";

import { useEffect, useState } from "react";

interface TrailerModalProps {
  movieId: number;
}

interface TrailerPayload {
  key: string | null;
  name: string | null;
  embedUrl: string | null;
}

export default function TrailerModal({ movieId }: TrailerModalProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [trailer, setTrailer] = useState<TrailerPayload | null>(null);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/movie/${movieId}/videos`);
        if (!res.ok) {
          throw new Error("트레일러 정보를 불러오지 못했습니다.");
        }
        const data = (await res.json()) as TrailerPayload;
        if (mounted) {
          setTrailer(data);
        }
      } catch {
        if (mounted) {
          setTrailer({ key: null, name: null, embedUrl: null });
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

  const embedUrl = trailer?.embedUrl ?? null;

  return (
    <>
      <button
        type="button"
        disabled={loading || !embedUrl}
        onClick={() => setOpen(true)}
        className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        {loading ? "트레일러 확인 중" : embedUrl ? "트레일러 보기" : "트레일러 준비 중"}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[var(--overlay)] p-4">
          <div className="w-full max-w-3xl rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold">{trailer?.name ?? "공식 트레일러"}</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                닫기
              </button>
            </div>
            {embedUrl ? (
              <iframe
                src={embedUrl}
                width="100%"
                height="500"
                frameBorder="0"
                allow="autoplay; fullscreen"
                allowFullScreen
              />
            ) : (
              <p className="py-10 text-center text-[var(--text-secondary)]">트레일러 준비 중</p>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
