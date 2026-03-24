"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { fetchWithTimeout } from "@/lib/fetchWithTimeout";
import type { TMDBMovieSummary } from "@/types/movie";

interface SearchBarProps {
  defaultValue?: string;
}

const RECENT_SEARCH_KEY = "cinetrack-recent-searches";
const MAX_RECENT = 3;
const LISTBOX_ID = "search-suggestions-listbox";

type DropdownItem =
  | { kind: "recent"; label: string }
  | { kind: "movie"; movie: TMDBMovieSummary }
  | { kind: "all"; label: string };

function readRecentSearches(): string[] {
  if (typeof window === "undefined") {
    return [];
  }
  const raw = localStorage.getItem(RECENT_SEARCH_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === "string").slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

function renderHighlightedText(text: string, keyword: string) {
  const trimmed = keyword.trim();
  if (!trimmed) {
    return text;
  }
  const lowerText = text.toLowerCase();
  const lowerKeyword = trimmed.toLowerCase();
  const start = lowerText.indexOf(lowerKeyword);
  if (start < 0) {
    return text;
  }
  const end = start + trimmed.length;
  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded bg-yellow-400/20 px-0.5 text-[var(--text-primary)]">
        {text.slice(start, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}

export default function SearchBar({ defaultValue = "" }: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(defaultValue);
  const [suggestions, setSuggestions] = useState<TMDBMovieSummary[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => readRecentSearches());
  const autocompleteCacheRef = useRef<Map<string, TMDBMovieSummary[]>>(new Map());
  const listboxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (query.length < 1) {
      setSuggestions([]);
      setActiveIndex(-1);
      setLoading(false);
      return;
    }

    const cacheKey = query.trim().toLowerCase();
    const cached = autocompleteCacheRef.current.get(cacheKey);
    if (cached) {
      setSuggestions(cached);
      setIsOpen(true);
      setActiveIndex(-1);
      setLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      void (async () => {
        try {
          setLoading(true);
          const res = await fetchWithTimeout(
            `/api/search/autocomplete?q=${encodeURIComponent(query)}`,
            {},
            5000,
          );
          if (!res.ok) {
            throw new Error("검색 제안을 불러오지 못했습니다.");
          }
          const data = (await res.json()) as TMDBMovieSummary[];
          setSuggestions(data);
          autocompleteCacheRef.current.set(cacheKey, data);
          setIsOpen(true);
          setActiveIndex(-1);
        } catch {
          setSuggestions([]);
          setIsOpen(true);
        } finally {
          setLoading(false);
        }
      })();
    }, 200);

    return () => {
      clearTimeout(timer);
    };
  }, [query]);

  const dropdownItems = useMemo<DropdownItem[]>(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const recentItems = recentSearches
      .filter((term) => (normalizedQuery ? term.toLowerCase().includes(normalizedQuery) : true))
      .map<DropdownItem>((term) => ({ kind: "recent", label: term }));
    const movieItems = suggestions.map<DropdownItem>((movie) => ({ kind: "movie", movie }));
    const items: DropdownItem[] = [...recentItems, ...movieItems];
    if (query.trim()) {
      items.push({ kind: "all", label: "전체 결과 보기" });
    }
    return items;
  }, [query, recentSearches, suggestions]);
  const hasRecentItems = dropdownItems.some((item) => item.kind === "recent");

  const persistRecentSearch = (keyword: string) => {
    const trimmed = keyword.trim();
    if (!trimmed) {
      return;
    }
    const next = [trimmed, ...recentSearches.filter((item) => item !== trimmed)].slice(0, MAX_RECENT);
    setRecentSearches(next);
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
  };

  const moveToSearchResult = () => {
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }
    persistRecentSearch(trimmed);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    setIsOpen(false);
  };

  const activeDescendantId =
    activeIndex >= 0 && activeIndex < dropdownItems.length ? `search-option-${activeIndex}` : undefined;

  useEffect(() => {
    if (!isOpen || activeIndex < 0 || !listboxRef.current) {
      return;
    }
    const activeElement = listboxRef.current.querySelector<HTMLElement>(
      `#search-option-${activeIndex}`,
    );
    activeElement?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, isOpen]);

  return (
    <section className="border-b border-[var(--bdr)] bg-[var(--sur)]/92 px-4 py-3">
      <div className="mx-auto w-full max-w-[980px]">
      <p className="mb-2 text-[9px] tracking-[0.4em] text-[var(--t2)] uppercase">영화 검색</p>
      <div className="relative w-full">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (activeIndex >= 0 && dropdownItems[activeIndex]) {
            const activeItem = dropdownItems[activeIndex];
            if (activeItem.kind === "movie") {
              persistRecentSearch(query || activeItem.movie.title);
              router.push(`/movie/${activeItem.movie.id}`);
            }
            if (activeItem.kind === "recent") {
              persistRecentSearch(activeItem.label);
              router.push(`/search?q=${encodeURIComponent(activeItem.label)}`);
            }
            if (activeItem.kind === "all") {
              moveToSearchResult();
            }
          } else {
            moveToSearchResult();
          }
          setIsOpen(false);
        }}
        className="flex"
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            setTimeout(() => setIsOpen(false), 120);
          }}
          onKeyDown={(event) => {
            const itemCount = dropdownItems.length;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              if (itemCount > 0) {
                setActiveIndex((index) => Math.min(index + 1, itemCount - 1));
              }
              setIsOpen(true);
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveIndex((index) => Math.max(index - 1, -1));
            }
            if (event.key === "Home" && itemCount > 0) {
              event.preventDefault();
              setActiveIndex(0);
            }
            if (event.key === "End" && itemCount > 0) {
              event.preventDefault();
              setActiveIndex(itemCount - 1);
            }
            if (event.key === "Escape") {
              setIsOpen(false);
              setActiveIndex(-1);
            }
          }}
          placeholder="영화 제목을 검색하세요"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={LISTBOX_ID}
          aria-activedescendant={activeDescendantId}
          className="w-full border border-[var(--bdr)] bg-[var(--bg)] px-4 py-2.5 text-[13px] text-[var(--t1)] outline-none placeholder:text-[var(--t3)] focus:border-[var(--focus)]"
        />
        <button
          type="submit"
          className="border border-l-0 border-[var(--bdr)] bg-[var(--sur2)] px-4 text-[10px] tracking-[0.2em] text-[var(--t1)] uppercase hover:bg-[var(--yel)] hover:text-[var(--bg)]"
        >
          Search
        </button>
      </form>

      {isOpen ? (
        <div
          id={LISTBOX_ID}
          role="listbox"
          ref={listboxRef}
          className="absolute z-20 mt-1 max-h-96 w-full overflow-y-auto border border-[var(--bdr)] bg-[var(--sur)] p-1 shadow-[0_14px_28px_rgba(0,0,0,0.35)]"
        >
          {hasRecentItems ? (
            <div className="mb-1 flex items-center justify-between px-2 py-1 text-xs text-[var(--text-secondary)]">
              <span>최근 검색</span>
              <button
                type="button"
                className="px-1 py-0.5 hover:bg-[var(--sur2)]"
                onMouseDown={(event) => {
                  event.preventDefault();
                  setRecentSearches([]);
                  localStorage.removeItem(RECENT_SEARCH_KEY);
                }}
              >
                전체 삭제
              </button>
            </div>
          ) : null}
          {loading ? <p className="p-2 text-sm text-[var(--text-secondary)]">검색 중...</p> : null}
          {!loading && dropdownItems.length === 0 ? (
            <p className="p-2 text-sm text-[var(--text-secondary)]">검색 결과 없음</p>
          ) : null}
          {dropdownItems.map((item, index) => {
            const isActive = index === activeIndex;
            const optionId = `search-option-${index}`;

            if (item.kind === "recent") {
              return (
                <button
                  key={`recent-${item.label}`}
                  id={optionId}
                  role="option"
                  aria-selected={isActive}
                  type="button"
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm ${
                    isActive ? "bg-[var(--sur2)] text-[var(--t1)]" : "text-[var(--t2)] hover:bg-[var(--sur2)] hover:text-[var(--t1)]"
                  }`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    persistRecentSearch(item.label);
                    router.push(`/search?q=${encodeURIComponent(item.label)}`);
                    setIsOpen(false);
                  }}
                >
                  <span className="text-[var(--text-secondary)]">최근</span>
                <span className="line-clamp-1">{renderHighlightedText(item.label, query)}</span>
                </button>
              );
            }

            if (item.kind === "movie") {
              const posterUrl = item.movie.poster_path
                ? `https://image.tmdb.org/t/p/w92${item.movie.poster_path}`
                : "/placeholder-poster.svg";
              const year = item.movie.release_date ? item.movie.release_date.slice(0, 4) : "미정";
              return (
                <button
                  key={item.movie.id}
                  id={optionId}
                  role="option"
                  aria-selected={isActive}
                  type="button"
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left ${
                    isActive ? "bg-[var(--sur2)] text-[var(--t1)]" : "text-[var(--t2)] hover:bg-[var(--sur2)] hover:text-[var(--t1)]"
                  }`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    persistRecentSearch(query || item.movie.title);
                    router.push(`/movie/${item.movie.id}`);
                    setIsOpen(false);
                  }}
                >
                  <div className="relative h-12 w-8 overflow-hidden rounded">
                    <Image src={posterUrl} alt={item.movie.title} fill sizes="32px" className="object-cover" />
                  </div>
                  <p className="line-clamp-1 text-sm">
                    {renderHighlightedText(item.movie.title, query)} · {year} · ★{" "}
                    {item.movie.vote_average.toFixed(1)}
                  </p>
                </button>
              );
            }

            return (
              <button
                key="all-results"
                id={optionId}
                role="option"
                aria-selected={isActive}
                type="button"
                className={`mt-1 w-full px-3 py-2 text-left text-sm text-[var(--accent-2)] ${
                  isActive ? "bg-[var(--sur2)]" : "hover:bg-[var(--sur2)]"
                }`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => {
                  event.preventDefault();
                  moveToSearchResult();
                }}
              >
                {item.label}
              </button>
            );
          })}
          <p className="sr-only" aria-live="polite">
            {loading
              ? "자동완성 검색 중입니다."
              : dropdownItems.length > 0
                ? `${dropdownItems.length}개의 자동완성 항목이 있습니다.`
                : "자동완성 결과가 없습니다."}
          </p>
        </div>
      ) : null}
      </div>
      </div>
    </section>
  );
}
