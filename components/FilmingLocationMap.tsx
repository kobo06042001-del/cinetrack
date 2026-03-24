"use client";

import { useEffect, useMemo, useState } from "react";

import { fetchWithRetry, isAbortError } from "@/lib/fetchWithTimeout";
import type { FilmingLocation } from "@/types/movie";

interface FilmingLocationMapProps {
  movieId: number;
}

interface CreateLocationPayload {
  placeName: string;
  address: string;
  lat: number;
  lng: number;
  description: string;
  sceneHint: string;
  spoilerLevel: number;
}

function toMapEmbedUrl(lat: number, lng: number, key: string | null): string {
  if (!key) {
    return `https://www.google.com/maps?q=${lat},${lng}&z=14&output=embed`;
  }
  return `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(key)}&q=${lat},${lng}&zoom=14`;
}

export default function FilmingLocationMap({ movieId }: FilmingLocationMapProps) {
  const [locations, setLocations] = useState<FilmingLocation[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSpoiler, setShowSpoiler] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [addressSuggestions, setAddressSuggestions] = useState<string[]>([]);

  const [formState, setFormState] = useState<CreateLocationPayload>({
    placeName: "",
    address: "",
    lat: 0,
    lng: 0,
    description: "",
    sceneHint: "",
    spoilerLevel: 0,
  });

  const mapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? null;

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetchWithRetry(`/api/movie/${movieId}/locations?spoiler=true`, {}, { retries: 1 });
        if (!res.ok) {
          throw new Error("촬영지 정보를 불러오지 못했습니다.");
        }
        const data = (await res.json()) as { locations?: FilmingLocation[] };
        if (mounted) {
          const next = data.locations ?? [];
          setLocations(next);
          setSelectedIndex(0);
        }
      } catch (fetchError) {
        if (!mounted) {
          return;
        }
        setLocations([]);
        setError(
          isAbortError(fetchError)
            ? "촬영지 정보를 불러오지 못했습니다."
            : fetchError instanceof Error
              ? fetchError.message
              : "촬영지 정보를 불러오지 못했습니다.",
        );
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
  }, [movieId]);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      if (!showReportModal) {
        return;
      }
      const address = formState.address.trim();
      if (address.length < 2) {
        setAddressSuggestions([]);
        return;
      }
      try {
        const res = await fetchWithRetry(`/api/maps/autocomplete?q=${encodeURIComponent(address)}`, {}, { retries: 0 });
        if (!res.ok) {
          return;
        }
        const data = (await res.json()) as { results?: string[] };
        if (mounted) {
          setAddressSuggestions(data.results ?? []);
        }
      } catch {
        if (mounted) {
          setAddressSuggestions([]);
        }
      }
    };
    void run();
    return () => {
      mounted = false;
    };
  }, [formState.address, showReportModal]);

  const visibleLocations = useMemo(() => {
    if (showSpoiler) {
      return locations;
    }
    return locations.filter((location) => location.spoilerLevel === 0);
  }, [locations, showSpoiler]);

  const selectedLocation = visibleLocations[selectedIndex] ?? null;

  useEffect(() => {
    if (!selectedLocation) {
      setSelectedIndex(0);
    } else if (selectedIndex >= visibleLocations.length) {
      setSelectedIndex(0);
    }
  }, [selectedIndex, selectedLocation, visibleLocations.length]);

  const noData = !loading && visibleLocations.length === 0;
  if (noData) {
    return null;
  }

  return (
    <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">실제 촬영지 지도</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSpoiler((prev) => !prev)}
            className={`rounded-full border px-3 py-1 text-xs ${
              showSpoiler
                ? "border-[var(--accent)] bg-[rgba(204,76,62,0.2)] text-[var(--accent)]"
                : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            }`}
          >
            {showSpoiler ? "스포일러 포함 보기 ON" : "스포일러 포함 보기"}
          </button>
          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            className="rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-2)] hover:text-[var(--text-primary)]"
          >
            촬영지 제보하기
          </button>
        </div>
      </div>

      {loading ? <p className="text-sm text-[var(--text-secondary)]">촬영지 정보를 불러오는 중...</p> : null}
      {error ? <p className="text-sm text-[var(--text-secondary)]">{error}</p> : null}
      {submitMessage ? <p className="text-sm text-[var(--accent-2)]">{submitMessage}</p> : null}

      {selectedLocation && !loading ? (
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {visibleLocations.map((location, index) => {
              const isSelected = index === selectedIndex;
              return (
                <button
                  key={location.id}
                  type="button"
                  onClick={() => setSelectedIndex(index)}
                  className={`w-full rounded-lg border p-3 text-left ${
                    isSelected
                      ? "border-[var(--accent-2)] bg-[var(--bg-elevated)]"
                      : "border-[var(--border)] bg-[var(--bg-elevated)]/75 hover:border-[var(--accent-2)]"
                  }`}
                >
                  <p className="text-sm font-semibold">{location.placeName}</p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{location.address}</p>
                  {location.description ? (
                    <p className="mt-2 text-xs text-[var(--text-secondary)]">{location.description}</p>
                  ) : null}
                  {location.spoilerLevel > 0 ? (
                    <p className="mt-2 text-[11px] text-[var(--accent-2)]">스포일러 주의 레벨 {location.spoilerLevel}</p>
                  ) : null}
                </button>
              );
            })}
          </div>
          <div className="overflow-hidden rounded-lg border border-[var(--border)]">
            <iframe
              title={`${selectedLocation.placeName} 지도`}
              src={toMapEmbedUrl(selectedLocation.lat, selectedLocation.lng, mapsKey)}
              className="h-[420px] w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      ) : null}

      {showReportModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4">
          <div className="w-full max-w-xl rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">촬영지 제보</h3>
              <button
                type="button"
                className="text-sm text-[var(--text-secondary)]"
                onClick={() => setShowReportModal(false)}
              >
                닫기
              </button>
            </div>

            {!mapsKey ? (
              <p className="mb-3 text-xs text-[var(--text-secondary)]">
                Google Maps 키가 없어 자동완성은 비활성화되어 있습니다. 주소를 직접 입력해주세요.
              </p>
            ) : null}

            <div className="grid gap-3">
              <input
                value={formState.placeName}
                onChange={(event) => setFormState((prev) => ({ ...prev, placeName: event.target.value }))}
                className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--t1)] placeholder:text-[var(--t3)]"
                placeholder="장소명"
              />
              <input
                value={formState.address}
                onChange={(event) => setFormState((prev) => ({ ...prev, address: event.target.value }))}
                className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--t1)] placeholder:text-[var(--t3)]"
                placeholder="주소"
                list="location-address-suggestions"
              />
              <datalist id="location-address-suggestions">
                {addressSuggestions.map((suggestion) => (
                  <option key={suggestion} value={suggestion} />
                ))}
              </datalist>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={Number.isFinite(formState.lat) ? formState.lat : ""}
                  onChange={(event) => setFormState((prev) => ({ ...prev, lat: Number(event.target.value) }))}
                  className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--t1)] placeholder:text-[var(--t3)]"
                  placeholder="위도(lat)"
                />
                <input
                  type="number"
                  value={Number.isFinite(formState.lng) ? formState.lng : ""}
                  onChange={(event) => setFormState((prev) => ({ ...prev, lng: Number(event.target.value) }))}
                  className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--t1)] placeholder:text-[var(--t3)]"
                  placeholder="경도(lng)"
                />
              </div>
              <textarea
                value={formState.description}
                onChange={(event) => setFormState((prev) => ({ ...prev, description: event.target.value }))}
                className="min-h-20 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--t1)] placeholder:text-[var(--t3)]"
                placeholder="설명"
              />
              <input
                value={formState.sceneHint}
                onChange={(event) => setFormState((prev) => ({ ...prev, sceneHint: event.target.value }))}
                className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--t1)] placeholder:text-[var(--t3)]"
                placeholder="장면 힌트(선택)"
              />
              <select
                value={formState.spoilerLevel}
                onChange={(event) =>
                  setFormState((prev) => ({ ...prev, spoilerLevel: Number.parseInt(event.target.value, 10) || 0 }))
                }
                className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--t1)]"
              >
                <option value={0}>스포일러 없음</option>
                <option value={1}>약한 스포일러</option>
                <option value={2}>강한 스포일러</option>
              </select>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--t2)] hover:text-[var(--t1)]"
                onClick={() => setShowReportModal(false)}
              >
                취소
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  try {
                    setSubmitting(true);
                    setSubmitMessage(null);
                    const res = await fetchWithRetry(`/api/movie/${movieId}/locations`, {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                      },
                      body: JSON.stringify(formState),
                    });
                    const data = (await res.json()) as { message?: string; error?: string };
                    if (!res.ok) {
                      throw new Error(data.error ?? "촬영지 제보에 실패했습니다.");
                    }
                    setSubmitMessage(data.message ?? "검토 후 반영됩니다.");
                    setShowReportModal(false);
                    setFormState({
                      placeName: "",
                      address: "",
                      lat: 0,
                      lng: 0,
                      description: "",
                      sceneHint: "",
                      spoilerLevel: 0,
                    });
                  } catch (submitError) {
                    setSubmitMessage(
                      submitError instanceof Error ? submitError.message : "촬영지 제보에 실패했습니다.",
                    );
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="rounded-md border border-[var(--accent)] bg-[var(--accent)] px-3 py-2 text-sm text-white disabled:opacity-60"
              >
                {submitting ? "제출 중..." : "제출하기"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
