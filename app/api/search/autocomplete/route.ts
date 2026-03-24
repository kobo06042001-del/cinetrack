import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseSearchQuery } from "@/lib/api/requestGuard";
import { searchMovies } from "@/lib/tmdb";

export const revalidate = 3600;

export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, "search-autocomplete", { maxRequests: 45, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const query = parseSearchQuery(req.nextUrl.searchParams.get("q"));
  if (!query) {
    return NextResponse.json([]);
  }

  try {
    const [koResult, enResult] = await Promise.allSettled([
      searchMovies(query, "ko-KR"),
      searchMovies(query, "en-US"),
    ]);

    const ko = koResult.status === "fulfilled" ? koResult.value : [];
    const en = enResult.status === "fulfilled" ? enResult.value : [];
    const merged = [...ko, ...en];
    const deduped = merged.filter((movie, index, list) => {
      return list.findIndex((item) => item.id === movie.id) === index;
    });

    return NextResponse.json(deduped.slice(0, 8));
  } catch {
    return NextResponse.json([]);
  }
}
