import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseMovieId } from "@/lib/api/requestGuard";
import { prisma } from "@/lib/prisma";
import { getMovieDetails } from "@/lib/tmdb";

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface CreateLocationBody {
  placeName?: string;
  address?: string;
  lat?: number;
  lng?: number;
  description?: string;
  sceneHint?: string;
  spoilerLevel?: number;
}

export async function GET(req: NextRequest, context: RouteContext) {
  const limited = enforceRateLimit(req, "movie-locations-get", { maxRequests: 120, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { id } = await context.params;
  const movieId = parseMovieId(id);
  if (!movieId) {
    return NextResponse.json({ error: "유효하지 않은 영화 ID입니다." }, { status: 400 });
  }

  const spoilerParam = req.nextUrl.searchParams.get("spoiler");
  const includeSpoiler = spoilerParam === "true";

  try {
    const locations = await prisma.filmingLocation.findMany({
      where: {
        movieId,
        isApproved: true,
        ...(includeSpoiler ? {} : { spoilerLevel: 0 }),
      },
      orderBy: [{ spoilerLevel: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ locations });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "촬영지 정보를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  const limited = enforceRateLimit(req, "movie-locations-post", { maxRequests: 20, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const { id } = await context.params;
  const movieId = parseMovieId(id);
  if (!movieId) {
    return NextResponse.json({ error: "유효하지 않은 영화 ID입니다." }, { status: 400 });
  }

  let body: CreateLocationBody;
  try {
    body = (await req.json()) as CreateLocationBody;
  } catch {
    return NextResponse.json({ error: "요청 본문이 올바르지 않습니다." }, { status: 400 });
  }

  const placeName = body.placeName?.trim() ?? "";
  const address = body.address?.trim() ?? "";
  const description = body.description?.trim() ?? "";
  const sceneHint = body.sceneHint?.trim() ?? "";
  const lat = typeof body.lat === "number" ? body.lat : Number.NaN;
  const lng = typeof body.lng === "number" ? body.lng : Number.NaN;
  const spoilerLevelRaw = typeof body.spoilerLevel === "number" ? body.spoilerLevel : 0;
  const spoilerLevel = Math.max(0, Math.min(2, Math.trunc(spoilerLevelRaw)));

  if (!placeName || !address || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: "장소명, 주소, 좌표는 필수입니다." }, { status: 400 });
  }

  try {
    let movieTitle = `Movie #${movieId}`;
    try {
      const detail = await getMovieDetails(movieId);
      movieTitle = detail.title || movieTitle;
    } catch {
      // TMDB 조회 실패 시에도 제보 저장은 허용한다.
    }

    const created = await prisma.filmingLocation.create({
      data: {
        movieId,
        movieTitle,
        placeName,
        address,
        lat,
        lng,
        description: description || null,
        sceneHint: sceneHint || null,
        spoilerLevel,
        isApproved: false,
      },
    });

    return NextResponse.json(
      {
        location: created,
        message: "촬영지 제보가 접수되었습니다. 검토 후 반영됩니다.",
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "촬영지 제보 저장에 실패했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
