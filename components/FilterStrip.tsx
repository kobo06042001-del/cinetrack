"use client";

import { useState } from "react";

const FILTERS = ["넷플릭스 · 무료", "왓챠 · 유료", "웨이브 · 렌탈"];

export default function FilterStrip() {
  const [active, setActive] = useState("넷플릭스 · 무료");

  return (
    <section className="border-b border-[var(--bdr)] bg-[var(--sur)]/90 px-4 py-3">
      <div className="mx-auto flex w-full max-w-[980px] flex-wrap items-center gap-2">
        <span className="mr-2 text-[9px] tracking-[0.4em] text-[var(--t2)] uppercase">시청 가능</span>
        {FILTERS.map((filter) => {
          const isActive = filter === active;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setActive(filter)}
              className={`border px-2 py-1 text-[9px] tracking-[0.2em] uppercase ${
                isActive
                  ? "border-[var(--ok)] bg-[var(--ok-bg)] text-[var(--ok)]"
                  : "border-[var(--bdr)] text-[var(--t2)] hover:border-[var(--accent-2)] hover:bg-[var(--warn-bg)] hover:text-[var(--t1)]"
              }`}
            >
              {filter}
            </button>
          );
        })}
      </div>
    </section>
  );
}
