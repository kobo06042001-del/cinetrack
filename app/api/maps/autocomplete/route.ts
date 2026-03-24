import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit, parseSearchQuery } from "@/lib/api/requestGuard";
import { fetchWithTimeout } from "@/lib/fetchWithTimeout";

interface GoogleAutocompleteResponse {
  status?: string;
  predictions?: Array<{
    description?: string;
  }>;
}

export async function GET(req: NextRequest) {
  const limited = enforceRateLimit(req, "maps-autocomplete", { maxRequests: 50, windowMs: 60_000 });
  if (limited) {
    return limited;
  }

  const q = parseSearchQuery(req.nextUrl.searchParams.get("q"));
  if (!q) {
    return NextResponse.json({ results: [] });
  }

  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
  if (!key) {
    return NextResponse.json({ results: [] });
  }

  try {
    const url =
      `https://maps.googleapis.com/maps/api/place/autocomplete/json` +
      `?input=${encodeURIComponent(q)}&language=ko&types=geocode&key=${encodeURIComponent(key)}`;
    const res = await fetchWithTimeout(url, { next: { revalidate: 60 * 60 * 6 } }, 12000);
    if (!res.ok) {
      throw new Error(`Google Places 요청 실패: ${res.status}`);
    }
    const json = (await res.json()) as GoogleAutocompleteResponse;
    if (json.status !== "OK" && json.status !== "ZERO_RESULTS") {
      return NextResponse.json({ results: [] });
    }
    const results = (json.predictions ?? [])
      .map((prediction) => prediction.description ?? "")
      .filter((description) => description.length > 0)
      .slice(0, 5);
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
