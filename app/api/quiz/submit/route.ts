import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseMovieId } from "@/lib/api/requestGuard";
import { addToSortedSet, getCache, getSortedSetTop, setCache } from "@/lib/cache";
import { buildTodayQuiz, scoreByHints, secondsUntilNextMidnight } from "@/lib/dailyQuiz";
import { prisma } from "@/lib/prisma";
import { ensureUserIdFromRequest, USER_COOKIE_NAME } from "@/lib/userIdentity";

interface QuizSubmitBody {
  movieId?: number;
  attempts?: number;
  hintsUsed?: number;
}

function weekKey(date: Date): string {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNumber = Math.ceil((((target.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNumber).padStart(2, "0")}`;
}

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "quiz-submit", { maxRequests: 20, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { userId, shouldSetCookie } = ensureUserIdFromRequest(req);

  let body: QuizSubmitBody;
  try {
    body = (await req.json()) as QuizSubmitBody;
  } catch {
    return NextResponse.json({ error: "요청 본문이 올바르지 않습니다." }, { status: 400 });
  }

  const movieId = typeof body.movieId === "number" ? parseMovieId(String(body.movieId)) : null;
  const attempts = typeof body.attempts === "number" ? Math.max(1, Math.trunc(body.attempts)) : 1;
  const hintsUsed = typeof body.hintsUsed === "number" ? Math.max(0, Math.trunc(body.hintsUsed)) : 0;
  if (!movieId) {
    return NextResponse.json({ error: "유효하지 않은 영화 ID입니다." }, { status: 400 });
  }

  try {
    const today = new Date().toISOString().split("T")[0];
    const existingAttempt = await prisma.quizAttempt.findUnique({
      where: {
        userId_quizDate: {
          userId,
          quizDate: today,
        },
      },
    });
    if (existingAttempt) {
      return NextResponse.json({
        correct: existingAttempt.isCorrect,
        score: existingAttempt.score,
        alreadyPlayed: true,
      });
    }

    const quizKey = `quiz:daily:${today}`;
    const cached = await getCache<Awaited<ReturnType<typeof buildTodayQuiz>>>(quizKey);
    const quiz = cached ?? (await buildTodayQuiz());
    if (!cached) {
      await setCache(quizKey, quiz, secondsUntilNextMidnight());
    }

    const correct = quiz.answer.movieId === movieId;
    const score = correct ? scoreByHints(hintsUsed) : 0;

    await prisma.quizAttempt.create({
      data: {
        userId,
        quizDate: today,
        quizType: quiz.quizType,
        movieId,
        attempts,
        hintsUsed,
        score,
        isCorrect: correct,
      },
    });

    const stat = await prisma.quizDailyStat.upsert({
      where: { quizDate: today },
      update: {
        totalAttempts: {
          increment: attempts,
        },
        totalSubmissions: {
          increment: 1,
        },
      },
      create: {
        quizDate: today,
        totalAttempts: attempts,
        totalSubmissions: 1,
        averageAttempts: attempts,
      },
    });
    const averageAttempts =
      stat.totalSubmissions > 0 ? stat.totalAttempts / stat.totalSubmissions : 0;
    await prisma.quizDailyStat.update({
      where: { quizDate: today },
      data: {
        averageAttempts,
      },
    });

    const weeklyKey = `quiz:leaderboard:${weekKey(new Date())}`;
    await addToSortedSet(weeklyKey, userId, score, 60 * 60 * 24 * 14);
    const leaderboard = await getSortedSetTop(weeklyKey, 10);

    const response = NextResponse.json({
      correct,
      answer: {
        movieId: quiz.answer.movieId,
        title: quiz.answer.title,
        posterPath: quiz.answer.posterPath,
      },
      score,
      averageAttempts: Number(averageAttempts.toFixed(1)),
      leaderboard: leaderboard.map((entry, index) => ({
        rank: index + 1,
        user: entry.member.slice(0, 8),
        score: Math.round(entry.score),
      })),
    });
    if (shouldSetCookie) {
      response.cookies.set({
        name: USER_COOKIE_NAME,
        value: userId,
        maxAge: 60 * 60 * 24 * 365,
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      });
    }
    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "퀴즈 제출에 실패했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
