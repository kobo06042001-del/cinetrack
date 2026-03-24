const SEARCH_MAX_QUERY_LENGTH = 80;

const ALLOWED_LANGUAGES = new Set([
  "ko-KR",
  "en-US",
  "ja-JP",
  "fr-FR",
  "de-DE",
  "es-ES",
]);

export function parseMovieId(raw: string): number | null {
  const movieId = Number.parseInt(raw, 10);
  if (!Number.isFinite(movieId) || movieId <= 0) {
    return null;
  }
  return movieId;
}

export function parseLanguage(raw: string | null, fallback: string): string {
  if (!raw) {
    return fallback;
  }
  if (!ALLOWED_LANGUAGES.has(raw)) {
    return fallback;
  }
  return raw;
}

export function parseSearchQuery(raw: string | null): string {
  const query = raw?.trim() ?? "";
  if (!query) {
    return "";
  }
  return query.slice(0, SEARCH_MAX_QUERY_LENGTH);
}
