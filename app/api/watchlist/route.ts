import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit } from "@/lib/api/requestGuard";
import { prisma } from "@/lib/prisma";
import { isWatchStatus } from "@/lib/watchlist";
import type { WatchlistMovie } from "@/types/movie";

type WatchlistWritePayload = {
  id: number;
  title: string;
  posterPath: string | null;
  releaseDate: string;
  status: string;
};

function toWatchlistMovie(item: {
  movieId: number;
  title: string;
  posterPath: string | null;
  releaseDate: string | null;
  status: string;
  updatedAt: Date;
}): WatchlistMovie | null {
  if (!isWatchStatus(item.status)) {
    return null;
  }

  return {
    id: item.movieId,
    title: item.title,
    posterPath: item.posterPath,
    releaseDate: item.releaseDate ?? "",
    status: item.status,
    updatedAt: item.updatedAt.getTime(),
  };
}

export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, "watchlist-get", { maxRequests: 120, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  try {
    const items = await prisma.watchlistItem.findMany({
      orderBy: { updatedAt: "desc" },
    });
    const movies = items.map(toWatchlistMovie).filter((item): item is WatchlistMovie => item !== null);
    return NextResponse.json({ movies });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "위시리스트를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "watchlist-upsert", { maxRequests: 80, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  let payload: WatchlistWritePayload;
  try {
    payload = (await req.json()) as WatchlistWritePayload;
  } catch {
    return NextResponse.json({ error: "요청 본문이 올바르지 않습니다." }, { status: 400 });
  }

  if (
    !Number.isFinite(payload.id) ||
    payload.id <= 0 ||
    typeof payload.title !== "string" ||
    payload.title.trim().length === 0 ||
    typeof payload.releaseDate !== "string" ||
    !isWatchStatus(payload.status)
  ) {
    return NextResponse.json({ error: "요청 데이터가 올바르지 않습니다." }, { status: 400 });
  }

  try {
    const item = await prisma.watchlistItem.upsert({
      where: { movieId: payload.id },
      update: {
        title: payload.title.trim(),
        posterPath: payload.posterPath,
        releaseDate: payload.releaseDate.trim(),
        status: payload.status,
      },
      create: {
        movieId: payload.id,
        title: payload.title.trim(),
        posterPath: payload.posterPath,
        releaseDate: payload.releaseDate.trim(),
        status: payload.status,
      },
    });

    const movie = toWatchlistMovie(item);
    if (!movie) {
      return NextResponse.json({ error: "저장된 상태 값이 올바르지 않습니다." }, { status: 500 });
    }
    return NextResponse.json({ movie });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "위시리스트 저장에 실패했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
