"use client";

import { useEffect, useState } from "react";

type ThemeMode = "dark" | "light";

function applyTheme(mode: ThemeMode) {
  document.documentElement.dataset.theme = mode;
}

export default function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    if (typeof window === "undefined") {
      return "dark";
    }
    const stored = localStorage.getItem("cinetrack-theme");
    if (stored === "dark" || stored === "light") {
      return stored;
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    applyTheme(mode);
    localStorage.setItem("cinetrack-theme", mode);
  }, [mode]);

  const nextMode: ThemeMode = mode === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => {
        setMode(nextMode);
      }}
      className="rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1 text-sm text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
      aria-label="테마 전환"
    >
      테마
    </button>
  );
}
