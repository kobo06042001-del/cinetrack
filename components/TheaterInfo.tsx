"use client";

import { useEffect, useMemo, useState } from "react";

import { fetchWithRetry, isAbortError } from "@/lib/fetchWithTimeout";
import type { TheaterSchedule, TMDBMovieDetails } from "@/types/movie";

interface TheaterInfoProps {
  movieId: number;
  movie: TMDBMovieDetails;
}

function getDDayLabel(dateText: string): string {
  const target = new Date(dateText).setHours(0, 0, 0, 0);
  const today = new Date().setHours(0, 0, 0, 0);
  const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
  if (diff <= 0) {
    return "오늘 개봉";
  }
  return `D-${diff}`;
}

export default function TheaterInfo({ movieId, movie }: TheaterInfoProps) {
  const [schedule, setSchedule] = useState<TheaterSchedule | null>(null);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isUpcoming = useMemo(
    () => ["Planned", "In Production", "Post Production"].includes(movie.status),
    [movie.status],
  );

  useEffect(() => {
    if (movie.status !== "Released") {
      return;
    }

    let mounted = true;
    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetchWithRetry(`/api/theaters/${movieId}`, {}, { retries: 1 });
        if (!res.ok) {
          throw new Error("상영일정을 불러오지 못했습니다.");
        }
        const data = (await res.json()) as TheaterSchedule;
        if (mounted) {
          setSchedule(data);
          const firstAvailableIndex = data.days.findIndex((day) => day.venues.length > 0);
          setSelectedDayIndex(firstAvailableIndex >= 0 ? firstAvailableIndex : 0);
        }
      } catch (fetchError) {
        if (mounted) {
          setError(
            isAbortError(fetchError)
              ? "상영일정을 불러오지 못했습니다."
              : fetchError instanceof Error
                ? fetchError.message
                : "상영일정을 불러오지 못했습니다.",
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
  }, [movieId, movie.status]);

  const normalizedDays = useMemo(() => {
    const days = schedule?.days ?? [];
    return days;
  }, [schedule]);

  const selectedDay = normalizedDays[selectedDayIndex] ?? null;

  return (
    <section className="border border-[var(--bdr)] bg-[var(--sur)]">
      <div className="border-b border-[var(--bdr)] px-4 py-3">
        <h2 className="text-[10px] tracking-[0.35em] text-[var(--t1)] uppercase">상영관 / 상영일정</h2>
      </div>

      {isUpcoming ? (
        <div className="space-y-2 px-4 py-4">
          <p className="inline-flex border border-[var(--info)] bg-[var(--info-bg)] px-3 py-1 text-sm text-[var(--info)]">
            {movie.release_date ? getDDayLabel(movie.release_date) : "개봉 미정"}
          </p>
          <p className="text-sm text-[var(--t2)]">
            개봉일: {movie.release_date || "미정"}
          </p>
        </div>
      ) : null}

      {movie.status === "Released" ? (
        <div className="space-y-3 px-4 py-4">
          <div className="flex items-center justify-between">
            <p className="inline-flex border border-[var(--info)] bg-[var(--info-bg)] px-2 py-1 text-[10px] tracking-[0.2em] text-[var(--info)] uppercase">
              상영중
            </p>
            <div className="flex gap-2 text-[10px] tracking-[0.15em] uppercase">
              <a className="border border-[var(--bdr)] bg-[var(--sur2)] px-2 py-1 text-[var(--t2)] hover:border-[var(--accent-2)] hover:text-[var(--t1)]" href="https://www.cgv.co.kr" target="_blank" rel="noreferrer">
                CGV
              </a>
              <a className="border border-[var(--bdr)] bg-[var(--sur2)] px-2 py-1 text-[var(--t2)] hover:border-[var(--accent-2)] hover:text-[var(--t1)]" href="https://www.lottecinema.co.kr" target="_blank" rel="noreferrer">
                롯데
              </a>
              <a className="border border-[var(--bdr)] bg-[var(--sur2)] px-2 py-1 text-[var(--t2)] hover:border-[var(--accent-2)] hover:text-[var(--t1)]" href="https://www.megabox.co.kr" target="_blank" rel="noreferrer">
                메가박스
              </a>
            </div>
          </div>

          {loading ? <p className="text-sm text-[var(--t2)]">상영일정을 불러오는 중...</p> : null}
          {error ? <p className="text-sm text-[var(--t2)]">{error}</p> : null}
          {!loading && schedule && schedule.nowPlayingInKr !== null ? (
            <p className="text-xs text-[var(--t2)]">
              TMDB 기준 국내 현재 상영 상태:{" "}
              <span className="text-[var(--t1)]">
                {schedule.nowPlayingInKr ? "상영 중" : "상영 중 아님"}
              </span>
            </p>
          ) : null}

          {!loading && schedule?.theaterCrawlerDisabled ? (
            <p className="border border-[var(--bdr)] bg-[var(--sur2)] px-3 py-2 text-xs text-[var(--t2)]">
              배포 환경(Vercel)에서는 극장 사이트 실시간 크롤링이 비활성화되어 있습니다. 위 링크에서 직접 확인해 주세요.
            </p>
          ) : null}

          {normalizedDays.length ? (
            <>
              <div className="grid grid-cols-7 border border-[var(--bdr)]">
                {normalizedDays.map((day, index) => {
                  const label = day.date.slice(5).replace("-", ".");
                  const isActive = index === selectedDayIndex;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => setSelectedDayIndex(index)}
                      className={`border-r border-[var(--bdr)] px-2 py-2 text-center last:border-r-0 ${
                        isActive ? "bg-[var(--warn-bg)]" : "hover:bg-[var(--sur2)]"
                      }`}
                    >
                      <p className="text-[11px] text-[var(--t1)]">{label}</p>
                      <p className="text-[10px] text-[var(--t2)]">{day.weekday}</p>
                      {day.isToday ? <p className="text-[10px] text-[var(--yel)]">오늘</p> : null}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-3">
                {selectedDay?.venues?.map((venue) => (
                  <article key={`${selectedDay.date}-${venue.venue}-${venue.branchName}`} className="border border-[var(--bdr)] bg-[var(--sur2)] p-3">
                    <p className="mb-2 text-[16px] text-[var(--t1)]">{venue.branchName}</p>
                    <div className="flex flex-wrap gap-2">
                      {venue.showtimes.map((time) => (
                        <div key={`${venue.branchName}-${time.startsAt}-${time.hall}`} className="border border-[var(--bdr)] bg-[var(--sur)]/95 px-3 py-2">
                          <p className="text-[20px] font-semibold leading-none text-[var(--t1)]">
                            {time.startsAt}
                            <span className="text-[14px] text-[var(--t2)]">~{time.endsAt}</span>
                          </p>
                          <p className="mt-1 text-[12px] text-[var(--t2)]">{time.hall}</p>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>

              <p className="text-[11px] text-[var(--t3)]">
                조회 시각: {schedule ? new Date(schedule.checkedAt).toLocaleString("ko-KR") : "-"} · 크롤링/캐시 기반 정보
              </p>
            </>
          ) : (
            !loading && (
              <p className="text-sm text-[var(--t2)]">
                표시 가능한 상영일정이 없습니다. (실시간 수집 결과 기준)
              </p>
            )
          )}
        </div>
      ) : null}

      {!isUpcoming && movie.status !== "Released" ? (
        <div className="px-4 py-4">
          <p className="inline-flex border border-[var(--bdr)] px-3 py-1 text-sm text-[var(--t2)]">개봉 미정</p>
        </div>
      ) : null}
    </section>
  );
}
