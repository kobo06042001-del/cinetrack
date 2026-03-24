import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit } from "@/lib/api/requestGuard";
import { getCache, setCache } from "@/lib/cache";
import { buildTodayQuiz, secondsUntilNextMidnight } from "@/lib/dailyQuiz";
import { prisma } from "@/lib/prisma";
import { ensureUserIdFromRequest, USER_COOKIE_NAME } from "@/lib/userIdentity";

export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, "quiz-today", { maxRequests: 40, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  try {
    const ttlSeconds = secondsUntilNextMidnight();
    const quizKey = `quiz:daily:${new Date().toISOString().split("T")[0]}`;
    const cached = await getCache<Awaited<ReturnType<typeof buildTodayQuiz>>>(quizKey);
    const quiz = cached ?? (await buildTodayQuiz());
    if (!cached) {
      await setCache(quizKey, quiz, ttlSeconds);
    }

    const { userId, shouldSetCookie } = ensureUserIdFromRequest(req);
    const existingAttempt = await prisma.quizAttempt.findUnique({
      where: {
        userId_quizDate: {
          userId,
          quizDate: quiz.dateKey,
        },
      },
    });
    const dailyStat = await prisma.quizDailyStat.findUnique({
      where: { quizDate: quiz.dateKey },
    });

    const response = NextResponse.json({
      quizType: quiz.quizType,
      hints: quiz.hints,
      blurLevel: quiz.blurLevel,
      options: quiz.options,
      todayAttempts: existingAttempt?.attempts ?? 0,
      isCompleted: Boolean(existingAttempt),
      averageAttempts: Number((dailyStat?.averageAttempts ?? 0).toFixed(1)),
      dateKey: quiz.dateKey,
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
    const message = error instanceof Error ? error.message : "오늘의 퀴즈를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
