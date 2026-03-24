import { chromium } from "playwright";

import { getCache, setCache } from "@/lib/cache";
import type { TheaterDailySchedule, TheaterSchedule, TheaterShowtime, TheaterVenueSchedule } from "@/types/movie";

const THEATER_CACHE_TTL = 60 * 60 * 6;
const WEEKDAYS_KO = ["일", "월", "화", "수", "목", "금", "토"];
const MAX_CONSECUTIVE_FAILURES = 3;
const BREAKER_COOLDOWN_MS = 5 * 60 * 1000;

let consecutiveFailures = 0;
let breakerDisabledUntil = 0;

function padNumber(value: number): string {
  return value.toString().padStart(2, "0");
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = padNumber(date.getMonth() + 1);
  const day = padNumber(date.getDate());
  return `${year}-${month}-${day}`;
}

function parseKoreanWeekday(dateText: string): string {
  const date = new Date(dateText);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return WEEKDAYS_KO[date.getDay()];
}

function uniqueShowtimes(items: TheaterShowtime[]): TheaterShowtime[] {
  const seen = new Set<string>();
  const merged: TheaterShowtime[] = [];
  for (const item of items) {
    const key = `${item.startsAt}-${item.endsAt}-${item.hall}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }
  return merged.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

function emptySchedule(): TheaterSchedule {
  return {
    cgv: false,
    lotteCinema: false,
    megaBox: false,
    checkedAt: new Date().toISOString(),
    days: [],
    nowPlayingInKr: null,
  };
}

export async function getTheaterSchedule(titleCandidates: string[]): Promise<TheaterSchedule> {
  const titles = titleCandidates
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.length > 0);
  const cacheKey = `theater:${titles.join("|")}`;
  const cached = await getCache<TheaterSchedule>(cacheKey);
  if (cached) {
    return cached;
  }

  if (Date.now() < breakerDisabledUntil) {
    return emptySchedule();
  }

  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(7000);
    page.setDefaultNavigationTimeout(20000);
    await page.goto("https://www.lottecinema.co.kr/NLCHS/Ticketing", {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    const movieSelected = await page.evaluate((candidates) => {
      const normalize = (value: string): string =>
        value.toLowerCase().replace(/\s+/g, "").replace(/[^\p{L}\p{N}]/gu, "");

      const normalized = candidates.map(normalize).filter(Boolean);
      const titles = Array.from(document.querySelectorAll(".movie_select_wrap .tit"));
      for (const node of titles) {
        const text = (node.textContent ?? "").trim();
        const textNormalized = normalize(text);
        const matched = normalized.some(
          (target) =>
            textNormalized === target || textNormalized.includes(target) || target.includes(textNormalized),
        );
        if (matched) {
          const clickable = node.closest("a");
          if (clickable instanceof HTMLElement) {
            clickable.click();
            return true;
          }
        }
      }
      return false;
    }, titles);

    if (!movieSelected) {
      const result = emptySchedule();
      await setCache(cacheKey, result, THEATER_CACHE_TTL);
      return result;
    }

    await page.waitForTimeout(350);

    const theaterNames = await page.evaluate(() => {
      const regionNodes = Array.from(document.querySelectorAll(".cinema_select_wrap .depth1"));
      const seoulNode =
        regionNodes.find((node) => node.textContent?.includes("서울(")) ?? regionNodes.find((node) => node.classList.contains("active"));
      if (!seoulNode) {
        return [];
      }

      const regionAnchor = seoulNode.querySelector(":scope > a");
      if (regionAnchor instanceof HTMLElement) {
        regionAnchor.click();
      }

      return Array.from(seoulNode.querySelectorAll(".depth2 li a"))
        .map((node) => (node.textContent ?? "").trim())
        .filter(Boolean)
        .slice(0, 4);
    });

    const dayVenueMap = new Map<string, TheaterVenueSchedule[]>();

    for (const theaterName of theaterNames) {
      await page.evaluate((targetTheater) => {
        const regionNodes = Array.from(document.querySelectorAll(".cinema_select_wrap .depth1"));
        const seoulNode =
          regionNodes.find((node) => node.textContent?.includes("서울(")) ?? regionNodes.find((node) => node.classList.contains("active"));
        if (!seoulNode) {
          return;
        }

        const regionAnchor = seoulNode.querySelector(":scope > a");
        if (regionAnchor instanceof HTMLElement) {
          regionAnchor.click();
        }

        const theaterAnchors = Array.from(seoulNode.querySelectorAll(".depth2 li a"));
        const matched = theaterAnchors.find((anchor) => (anchor.textContent ?? "").trim() === targetTheater);
        if (matched instanceof HTMLElement) {
          matched.click();
        }
      }, theaterName);

      await page.waitForTimeout(250);

      const playDates = await page.evaluate(() => {
        const inputs = Array.from(document.querySelectorAll("input[data-playdate][data-displayyn='Y']"));
        const unique = new Set<string>();
        for (const input of inputs) {
          const value = input.getAttribute("data-playdate");
          if (value) {
            unique.add(value);
          }
        }
        return Array.from(unique).sort().slice(0, 7);
      });

      for (const playDate of playDates) {
        await page.evaluate((targetDate) => {
          const inputs = Array.from(document.querySelectorAll("input[data-playdate][data-displayyn='Y']"));
          const target = inputs.find((input) => input.getAttribute("data-playdate") === targetDate);
          if (!target) {
            return;
          }

          const id = target.getAttribute("id");
          if (!id) {
            return;
          }

          const label = document.querySelector(`label[for="${id}"]`);
          if (label instanceof HTMLElement) {
            label.click();
            return;
          }

          if (target instanceof HTMLElement) {
            target.click();
          }
        }, playDate);

        await page.waitForTimeout(180);

        const showtimesRaw = await page.evaluate(() => {
          const anchors = Array.from(document.querySelectorAll(".time_select_wrap li a"));
          return anchors
            .map((anchor) => {
              const startsAt = anchor.querySelector("dd.time strong")?.textContent?.trim() ?? "";
              const endsRaw = anchor.querySelector("dd.time .tooltip")?.textContent?.trim() ?? "";
              const hall = anchor.querySelector("dd.hall")?.textContent?.trim() ?? "";
              const matchedEnd = endsRaw.match(/(\d{1,2}:\d{2})/);
              const endsAt = matchedEnd ? matchedEnd[1].replace(/^(\d):/, "0$1:") : "";
              return { startsAt, endsAt, hall };
            })
            .filter((slot) => /^\d{2}:\d{2}$/.test(slot.startsAt) && slot.hall.length > 0);
        });

        const showtimes = uniqueShowtimes(
          showtimesRaw.map((slot) => ({
            startsAt: slot.startsAt,
            endsAt: slot.endsAt || slot.startsAt,
            hall: slot.hall,
          })),
        );

        if (!showtimes.length) {
          continue;
        }

        const venueSchedule: TheaterVenueSchedule = {
          venue: "LOTTE",
          branchName: `롯데시네마 ${theaterName}`,
          showtimes,
        };

        const existing = dayVenueMap.get(playDate) ?? [];
        if (!existing.some((venue) => venue.branchName === venueSchedule.branchName)) {
          existing.push(venueSchedule);
          dayVenueMap.set(playDate, existing);
        }
      }
    }

    const days: TheaterDailySchedule[] = Array.from(dayVenueMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, venues]) => ({
        date,
        weekday: parseKoreanWeekday(date),
        isToday: date === formatDate(new Date()),
        venues,
      }));

    const result: TheaterSchedule = {
      cgv: false,
      lotteCinema: days.length > 0,
      megaBox: false,
      checkedAt: new Date().toISOString(),
      days,
      nowPlayingInKr: null,
    };

    consecutiveFailures = 0;
    breakerDisabledUntil = 0;
    await setCache(cacheKey, result, THEATER_CACHE_TTL);
    return result;
  } catch {
    consecutiveFailures += 1;
    if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
      breakerDisabledUntil = Date.now() + BREAKER_COOLDOWN_MS;
      consecutiveFailures = 0;
    }
    const result = emptySchedule();
    await setCache(cacheKey, result, THEATER_CACHE_TTL);
    return result;
  } finally {
    await browser.close();
  }
}
