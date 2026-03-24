"use client";

import { useEffect, useMemo, useState } from "react";

import { fetchWithRetry } from "@/lib/fetchWithTimeout";
import type { QuizType } from "@/lib/dailyQuiz";
import { useQuizStore } from "@/store/quizStore";

interface QuizOption {
  id: number;
  title: string;
}

interface QuizTodayResponse {
  quizType: QuizType;
  hints: string[];
  blurLevel: number;
  options: QuizOption[];
  todayAttempts: number;
  isCompleted: boolean;
  averageAttempts: number;
  dateKey: string;
}

interface QuizSubmitResponse {
  correct: boolean;
  answer: {
    movieId: number;
    title: string;
    posterPath: string | null;
  };
  score: number;
  averageAttempts: number;
  leaderboard: Array<{ rank: number; user: string; score: number }>;
  alreadyPlayed?: boolean;
}

export default function QuizPage() {
  const [quiz, setQuiz] = useState<QuizTodayResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMovieId, setSelectedMovieId] = useState<number | null>(null);
  const [hintStep, setHintStep] = useState(0);
  const [submitResult, setSubmitResult] = useState<QuizSubmitResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { streak, score, isCompleted, applyTodayMeta, submitResult: applySubmitResult, resetForNewDay } =
    useQuizStore();

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetchWithRetry("/api/quiz/today", {}, { retries: 1 });
        if (!res.ok) {
          throw new Error("오늘의 퀴즈를 불러오지 못했습니다.");
        }
        const data = (await res.json()) as QuizTodayResponse;
        if (!mounted) {
          return;
        }
        setQuiz(data);
        resetForNewDay(data.dateKey);
        applyTodayMeta({
          attempts: data.todayAttempts,
          completed: data.isCompleted,
          dateKey: data.dateKey,
        });
      } catch (fetchError) {
        if (!mounted) {
          return;
        }
        setError(fetchError instanceof Error ? fetchError.message : "오늘의 퀴즈를 불러오지 못했습니다.");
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
  }, [applyTodayMeta, resetForNewDay]);

  const visibleHints = useMemo(() => {
    if (!quiz) {
      return [];
    }
    return quiz.hints.slice(0, Math.max(1, hintStep + 1));
  }, [hintStep, quiz]);

  const effectiveScore = useMemo(() => {
    if (hintStep <= 0) return 100;
    if (hintStep === 1) return 70;
    if (hintStep === 2) return 40;
    return 10;
  }, [hintStep]);

  if (loading) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-8 md:px-6">
        <div className="h-[420px] animate-pulse rounded-xl border border-[var(--border)] bg-[var(--bg-surface)]" />
      </main>
    );
  }

  if (!quiz || error) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-8 md:px-6">
        <p className="text-sm text-[var(--text-secondary)]">{error ?? "퀴즈 데이터를 준비하지 못했습니다."}</p>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-8 md:px-6">
      <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">오늘의 영화 퀴즈</h1>
          <p className="text-sm text-[var(--text-secondary)]">스트릭: 🔥 {streak}일 연속</p>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
          <p className="text-sm text-[var(--text-secondary)]">퀴즈 유형: {quiz.quizType}</p>
          {quiz.quizType === "POSTER_BLUR" ? (
            <div className="mt-3 flex h-48 items-center justify-center rounded-md bg-[var(--bg)]">
              <div
                className="h-36 w-24 rounded-md bg-[var(--sur2)]"
                style={{ filter: `blur(${Math.max(0, quiz.blurLevel - hintStep * 6)}px)` }}
              />
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {visibleHints.map((hint) => (
                <p key={hint} className="text-sm text-[var(--text-secondary)]">
                  {hint}
                </p>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-[var(--text-secondary)]">힌트 사용 단계: {hintStep}/3</p>
          <button
            type="button"
            className="mt-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-2)] hover:text-[var(--text-primary)]"
            onClick={() => setHintStep((prev) => Math.min(3, prev + 1))}
            disabled={hintStep >= 3 || isCompleted}
          >
            힌트 더 보기
          </button>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">정답 후보를 선택하세요.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {quiz.options.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setSelectedMovieId(option.id)}
                className={`rounded-md border px-3 py-2 text-left text-sm ${
                  selectedMovieId === option.id
                    ? "border-[var(--accent)] bg-[rgba(204,76,62,0.2)]"
                    : "border-[var(--border)] bg-[var(--bg-elevated)] hover:border-[var(--accent-2)]"
                }`}
                disabled={isCompleted}
              >
                {option.title}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!selectedMovieId || submitting || isCompleted}
            onClick={async () => {
              if (!selectedMovieId) {
                return;
              }
              try {
                setSubmitting(true);
                const res = await fetchWithRetry("/api/quiz/submit", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({
                    movieId: selectedMovieId,
                    attempts: 1,
                    hintsUsed: hintStep,
                  }),
                });
                const data = (await res.json()) as QuizSubmitResponse;
                if (!res.ok) {
                  throw new Error("퀴즈 제출에 실패했습니다.");
                }
                setSubmitResult(data);
                applySubmitResult({
                  correct: data.correct,
                  score: data.score,
                  dateKey: quiz.dateKey,
                  attempts: 1,
                });
              } catch (submitError) {
                setError(submitError instanceof Error ? submitError.message : "퀴즈 제출에 실패했습니다.");
              } finally {
                setSubmitting(false);
              }
            }}
            className="rounded-full border border-[var(--accent)] bg-[var(--accent)] px-5 py-2 text-sm text-white hover:brightness-110 disabled:opacity-60"
          >
            {submitting ? "제출 중..." : "제출하기"}
          </button>
        </div>

        {submitResult ? (
          <div className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <p className="text-lg font-semibold">
              {submitResult.correct ? "정답입니다!" : "아쉽게도 오답입니다."}
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              정답: {submitResult.answer.title} · 점수: {submitResult.score}
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              오늘 평균 시도 횟수: {submitResult.averageAttempts.toFixed(1)}
            </p>
            <button
              type="button"
              className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-2)] hover:text-[var(--text-primary)]"
              onClick={async () => {
                const text =
                  "🎬 CineTrack 오늘의 퀴즈\n" +
                  `✅ 1번만에 맞췄어요!\n` +
                  `힌트 ${hintStep}개 사용 | ${effectiveScore}점\n` +
                  "오늘의 영화: ????? (스포 방지)\n" +
                  "👉 https://localhost:3000/quiz";
                await navigator.clipboard.writeText(text);
              }}
            >
              결과 공유 문구 복사
            </button>

            {submitResult.leaderboard?.length ? (
              <div className="space-y-1">
                <p className="text-sm font-medium">주간 리더보드 TOP 10</p>
                <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                  {submitResult.leaderboard.map((row) => (
                    <li key={`${row.rank}-${row.user}`} className="flex justify-between rounded border border-[var(--bdr)] bg-[var(--bg)] px-2 py-1">
                      <span>
                        #{row.rank} {row.user}
                      </span>
                      <span>{row.score}점</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}

        <p className="text-xs text-[var(--text-secondary)]">현재 저장 점수: {score}</p>
      </section>
    </main>
  );
}
