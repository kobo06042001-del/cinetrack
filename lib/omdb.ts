import { getCache, setCache } from "@/lib/cache";
import { fetchWithTimeout } from "@/lib/fetchWithTimeout";
import { AWARD_OVERRIDES } from "@/lib/awardsOverrides";
import type { MajorAwards, OMDbMovieResponse } from "@/types/movie";

const OMDB_API_KEY = process.env.OMDB_API_KEY;
const OMDB_BASE_URL = "https://www.omdbapi.com";

if (!process.env.OMDB_API_KEY) {
  console.warn("OMDB_API_KEY가 설정되지 않았습니다. .env.local을 확인하세요.");
}

interface OMDbRatingsResult {
  imdb: string | null;
  imdbVotes: string | null;
  metacritic: string | null;
  rottenTomatoes: string | null;
}

type AwardBucket =
  | "academy"
  | "cannes"
  | "venice"
  | "berlinale"
  | "goldenGlobe"
  | "bafta"
  | "criticsChoice";

const WIKIDATA_AWARDS_ENDPOINT = "https://query.wikidata.org/sparql";
const WIKIDATA_AWARDS_TTL_SECONDS = 60 * 60 * 24 * 7;

function splitAwardSentences(awardsText: string): string[] {
  return awardsText
    .split(/[.;]/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function pickWinningSentence(awardsText: string, patterns: RegExp[]): string | null {
  const segments = splitAwardSentences(awardsText);
  for (const segment of segments) {
    const lower = segment.toLowerCase();
    const hasTarget = patterns.some((pattern) => pattern.test(lower));
    if (!hasTarget) {
      continue;
    }
    const hasWinSignal = /(won|winner|awarded|award winner|palme d'or|golden lion|golden bear)/i.test(segment);
    const hasNominationSignal = /nominat/i.test(segment);
    if (hasWinSignal && !hasNominationSignal) {
      return segment;
    }
  }
  return null;
}

function matchAwardBucket(label: string): AwardBucket | null {
  const lower = label.toLowerCase();
  if (/(academy award|oscar)/.test(lower)) {
    return "academy";
  }
  if (/(cannes|palme d'or)/.test(lower)) {
    return "cannes";
  }
  if (/(venice|golden lion|coppa volpi)/.test(lower)) {
    return "venice";
  }
  if (/(berlinale|berlin international film festival|golden bear|silver bear)/.test(lower)) {
    return "berlinale";
  }
  if (/golden globe/.test(lower)) {
    return "goldenGlobe";
  }
  if (/(bafta|british academy film)/.test(lower)) {
    return "bafta";
  }
  if (/(critics.? choice|broadcast film critics)/.test(lower)) {
    return "criticsChoice";
  }
  return null;
}

function mapKnownAwardCategory(rawLabel: string, bucket: AwardBucket): string | null {
  const lower = rawLabel.toLowerCase();
  const normalizedLower = lower.replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();

  const commonMappings: Array<[RegExp, string]> = [
    [/best picture|best film|outstanding film|motion picture of the year/i, "작품상"],
    [/best director|outstanding direction/i, "감독상"],
    [/best actor.*supporting|supporting actor/i, "남우조연상"],
    [/best actress.*supporting|supporting actress/i, "여우조연상"],
    [/best actor/i, "남우주연상"],
    [/best actress/i, "여우주연상"],
    [/best original screenplay|original screenplay|writing \(original\)/i, "각본상"],
    [/best adapted screenplay|adapted screenplay|writing \(adapted\)/i, "각색상"],
    [/best screenplay/i, "각본상"],
    [/best international feature film|best foreign language film|film not in the english language/i, "국제장편영화상"],
    [/best animated feature film|best animated feature/i, "장편애니메이션상"],
    [/best documentary feature|documentary feature/i, "장편다큐멘터리상"],
    [/best film editing|editing/i, "편집상"],
    [/best cinematography|cinematography/i, "촬영상"],
    [/best original score|music \(original score\)|original dramatic score/i, "음악상"],
    [/best original song|music \(original song\)|song/i, "주제가상"],
    [/best production design|production design|art direction/i, "미술상"],
    [/best costume design|costume design/i, "의상상"],
    [/best makeup and hairstyling|makeup and hairstyling|makeup/i, "분장상"],
    [/best sound|sound mixing|sound editing|sound/i, "음향상"],
    [/best visual effects|visual effects|special visual effects/i, "시각효과상"],
  ];

  for (const [pattern, label] of commonMappings) {
    if (pattern.test(normalizedLower)) {
      if (bucket === "goldenGlobe" && label === "작품상") {
        if (/drama/.test(normalizedLower)) {
          return "드라마 작품상";
        }
        if (/musical|comedy/.test(normalizedLower)) {
          return "코미디·뮤지컬 작품상";
        }
      }
      if (bucket === "goldenGlobe" && label === "남우주연상") {
        if (/drama/.test(normalizedLower)) {
          return "드라마 남우주연상";
        }
        if (/musical|comedy/.test(normalizedLower)) {
          return "코미디·뮤지컬 남우주연상";
        }
      }
      if (bucket === "goldenGlobe" && label === "여우주연상") {
        if (/drama/.test(normalizedLower)) {
          return "드라마 여우주연상";
        }
        if (/musical|comedy/.test(normalizedLower)) {
          return "코미디·뮤지컬 여우주연상";
        }
      }
      return label;
    }
  }

  const festivalMappings: Array<[RegExp, string]> = [
    [/palme d'?or/i, "황금종려상"],
    [/grand prix/i, "그랑프리"],
    [/jury prize/i, "심사위원상"],
    [/golden lion/i, "황금사자상"],
    [/silver lion/i, "은사자상"],
    [/coppa volpi/i, "볼피컵"],
    [/golden bear/i, "황금곰상"],
    [/silver bear/i, "은곰상"],
  ];

  for (const [pattern, label] of festivalMappings) {
    if (pattern.test(normalizedLower)) {
      return label;
    }
  }

  return null;
}

function normalizeAwardLabel(label: string, bucket: AwardBucket): string {
  const mapped = mapKnownAwardCategory(label, bucket);
  if (mapped) {
    return mapped;
  }

  let normalized = label.trim();
  normalized = normalized.replace(/^Academy Award for\s+/i, "");
  normalized = normalized.replace(/^Academy Award\s+/i, "");
  normalized = normalized.replace(/^Golden Globe Award for\s+/i, "");
  normalized = normalized.replace(/^Golden Globe Award\s+/i, "");
  normalized = normalized.replace(/^BAFTA Award for\s+/i, "");
  normalized = normalized.replace(/^BAFTA Award\s+/i, "");
  normalized = normalized.replace(/^British Academy Film Award for\s+/i, "");
  normalized = normalized.replace(/^Critics'? Choice (Movie )?Award for\s+/i, "");
  normalized = normalized.replace(/^Cannes Film Festival\s+/i, "");
  normalized = normalized.replace(/^Berlin International Film Festival\s+/i, "");
  normalized = normalized.replace(/^Venice Film Festival\s+/i, "");
  normalized = normalized.replace(/^Best\s+/i, "");
  normalized = normalized.replace(/\s*\(.*?\)\s*/g, " ");
  normalized = normalized.replace(/\s+/g, " ");
  normalized = normalized.replace(/\s+[–-]\s+/g, " ");
  normalized = normalized.replace(/\b(by|an|a|of|the|in|for|motion|picture|feature|film|performance)\b/gi, " ");

  const replacements: Array<[RegExp, string]> = [
    [/Picture/i, "작품상"],
    [/Director/i, "감독상"],
    [/Supporting Actor/i, "남우조연상"],
    [/Supporting Actress/i, "여우조연상"],
    [/Actor/i, "남우주연상"],
    [/Actress/i, "여우주연상"],
    [/Original Screenplay/i, "각본상"],
    [/Adapted Screenplay/i, "각색상"],
    [/Writing/i, "각본상"],
    [/International Feature Film/i, "국제장편영화상"],
    [/Animated Feature Film/i, "장편애니메이션상"],
    [/Animated Feature/i, "장편애니메이션상"],
    [/Film Editing/i, "편집상"],
    [/Cinematography/i, "촬영상"],
    [/Original Score/i, "음악상"],
    [/Original Song/i, "주제가상"],
    [/Production Design/i, "미술상"],
    [/Costume Design/i, "의상상"],
    [/Makeup and Hairstyling/i, "분장상"],
    [/Sound/i, "음향상"],
    [/Visual Effects/i, "시각효과상"],
    [/Palme d'Or/i, "황금종려상"],
    [/Grand Prix/i, "그랑프리"],
    [/Jury Prize/i, "심사위원상"],
    [/Golden Lion/i, "황금사자상"],
    [/Silver Lion/i, "은사자상"],
    [/Coppa Volpi/i, "볼피컵"],
    [/Golden Bear/i, "황금곰상"],
    [/Silver Bear/i, "은곰상"],
  ];

  for (const [pattern, value] of replacements) {
    if (pattern.test(normalized)) {
      normalized = normalized.replace(pattern, value);
    }
  }

  if (bucket === "academy" && !normalized.endsWith("상")) {
    normalized = `${normalized}상`;
  }

  const cleaned = normalized.replace(/\s+/g, " ").trim();
  if (!/[가-힣A-Za-z]/.test(cleaned)) {
    return "";
  }
  if (!/[가-힣]/.test(cleaned)) {
    return "";
  }
  return cleaned;
}

async function fetchWikidataAwardLabels(imdbId: string): Promise<string[]> {
  const cacheKey = `wikidata:awards:${imdbId}`;
  const cached = await getCache<string[]>(cacheKey);
  if (cached) {
    return cached;
  }

  const sparql = `
SELECT ?awardLabel WHERE {
  ?item wdt:P345 "${imdbId}".
  ?item p:P166 ?statement.
  ?statement ps:P166 ?award.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
`;

  const url = `${WIKIDATA_AWARDS_ENDPOINT}?format=json&query=${encodeURIComponent(sparql)}`;
  const res = await fetchWithTimeout(
    url,
    {
      headers: {
        Accept: "application/sparql-results+json",
        "User-Agent": "CineTrack/1.0 (movie awards enrichment)",
      },
      next: { revalidate: WIKIDATA_AWARDS_TTL_SECONDS },
    },
    20000,
  );
  if (!res.ok) {
    throw new Error(`Wikidata 요청 실패: ${res.status}`);
  }

  const json = (await res.json()) as {
    results?: { bindings?: Array<{ awardLabel?: { value?: string } }> };
  };

  const labels = (json.results?.bindings ?? [])
    .map((binding) => binding.awardLabel?.value?.trim() ?? "")
    .filter((label) => label.length > 0);
  await setCache(cacheKey, labels, WIKIDATA_AWARDS_TTL_SECONDS);
  return labels;
}

function pickWinnersFromWikidata(labels: string[], bucket: AwardBucket): string | null {
  const filtered = labels
    .filter((label) => matchAwardBucket(label) === bucket)
    .map((label) => normalizeAwardLabel(label, bucket));

  const unique = Array.from(new Set(filtered)).filter((value) => value.length > 0);
  if (unique.length === 0) {
    return null;
  }
  return unique.slice(0, 4).join(", ");
}

export async function getOMDbRatings(imdbId: string | null): Promise<OMDbRatingsResult | null> {
  if (!imdbId || !OMDB_API_KEY) {
    return null;
  }

  const cacheKey = `omdb:${imdbId}`;
  try {
    const cached = await getCache<OMDbMovieResponse>(cacheKey);
    const data =
      cached ??
      (await (async () => {
        const res = await fetchWithTimeout(`${OMDB_BASE_URL}/?i=${imdbId}&apikey=${OMDB_API_KEY}`, {
          next: { revalidate: 60 * 60 * 24 },
        });
        if (!res.ok) {
          throw new Error(`OMDb 요청 실패: ${res.status}`);
        }
        const json = (await res.json()) as OMDbMovieResponse;
        await setCache(cacheKey, json);
        return json;
      })());

    if (data.Response === "False") {
      return null;
    }

    const rottenTomatoes =
      data.Ratings?.find((item) => item.Source === "Rotten Tomatoes")?.Value ?? null;

    return {
      imdb: data.imdbRating !== "N/A" ? data.imdbRating : null,
      imdbVotes: data.imdbVotes !== "N/A" ? data.imdbVotes : null,
      metacritic: data.Metascore !== "N/A" ? data.Metascore : null,
      rottenTomatoes,
    };
  } catch (error) {
    console.error("OMDb fetch 실패:", error);
    return null;
  }
}

export async function getOMDbAwards(imdbId: string | null): Promise<MajorAwards> {
  if (!imdbId || !OMDB_API_KEY) {
    return {
      academy: null,
      cannes: null,
      venice: null,
      berlinale: null,
      goldenGlobe: null,
      bafta: null,
      criticsChoice: null,
      rawAwards: null,
    };
  }

  const cacheKey = `omdb:${imdbId}`;

  try {
    const cached = await getCache<OMDbMovieResponse>(cacheKey);
    const data =
      cached ??
      (await (async () => {
        const res = await fetchWithTimeout(`${OMDB_BASE_URL}/?i=${imdbId}&apikey=${OMDB_API_KEY}`, {
          next: { revalidate: 60 * 60 * 24 },
        });
        if (!res.ok) {
          throw new Error(`OMDb 요청 실패: ${res.status}`);
        }
        const json = (await res.json()) as OMDbMovieResponse;
        await setCache(cacheKey, json);
        return json;
      })());

    if (data.Response === "False") {
      return {
        academy: null,
        cannes: null,
        venice: null,
        berlinale: null,
        goldenGlobe: null,
        bafta: null,
        criticsChoice: null,
        rawAwards: null,
      };
    }

    const awardsText = data.Awards && data.Awards !== "N/A" ? data.Awards : null;
    const manualOverride = AWARD_OVERRIDES[imdbId];
    let wikidataLabels: string[] = [];
    try {
      wikidataLabels = await fetchWikidataAwardLabels(imdbId);
    } catch (error) {
      // 수상 카테고리 확장 소스 실패 시 OMDb 요약으로 안전하게 폴백한다.
      console.warn("Wikidata awards fetch 실패:", error);
      wikidataLabels = [];
    }

    const academy =
      manualOverride?.academy ??
      pickWinnersFromWikidata(wikidataLabels, "academy") ??
      (awardsText ? pickWinningSentence(awardsText, [/oscar/, /academy award/]) : null);
    const cannes =
      manualOverride?.cannes ??
      pickWinnersFromWikidata(wikidataLabels, "cannes") ??
      (awardsText ? pickWinningSentence(awardsText, [/cannes/, /palme d'or/]) : null);
    const venice =
      manualOverride?.venice ??
      pickWinnersFromWikidata(wikidataLabels, "venice") ??
      (awardsText ? pickWinningSentence(awardsText, [/venice/, /golden lion/]) : null);
    const berlinale =
      manualOverride?.berlinale ??
      pickWinnersFromWikidata(wikidataLabels, "berlinale") ??
      (awardsText ? pickWinningSentence(awardsText, [/berlin/, /berlinale/, /golden bear/]) : null);
    const goldenGlobe =
      manualOverride?.goldenGlobe ??
      pickWinnersFromWikidata(wikidataLabels, "goldenGlobe") ??
      (awardsText ? pickWinningSentence(awardsText, [/golden globe/]) : null);
    const bafta =
      manualOverride?.bafta ??
      pickWinnersFromWikidata(wikidataLabels, "bafta") ??
      (awardsText ? pickWinningSentence(awardsText, [/bafta/, /british academy/]) : null);
    const criticsChoice =
      manualOverride?.criticsChoice ??
      pickWinnersFromWikidata(wikidataLabels, "criticsChoice") ??
      (awardsText ? pickWinningSentence(awardsText, [/critics choice/, /broadcast film critics/]) : null);

    return {
      academy,
      cannes,
      venice,
      berlinale,
      goldenGlobe,
      bafta,
      criticsChoice,
      rawAwards: awardsText,
    };
  } catch (error) {
    console.error("OMDb awards fetch 실패:", error);
    return {
      academy: null,
      cannes: null,
      venice: null,
      berlinale: null,
      goldenGlobe: null,
      bafta: null,
      criticsChoice: null,
      rawAwards: null,
    };
  }
}
