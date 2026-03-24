"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface SidebarItem {
  href: string;
  label: string;
  group: "core" | "new";
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { href: "/", label: "홈", group: "core" },
  { href: "/search", label: "검색", group: "core" },
  { href: "/watchlist", label: "위시리스트", group: "core" },
  { href: "/quiz", label: "데일리 퀴즈", group: "new" },
  { href: "/director/21684", label: "감독 타임라인", group: "new" },
  { href: "/actor/21684", label: "배우 관계망", group: "new" },
  { href: "/movie/496243", label: "촬영지 지도(예시)", group: "new" },
  { href: "/movie/238", label: "영화 DNA(예시)", group: "new" },
];

export default function GlobalSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-[240px] shrink-0 border-r border-[var(--border)] bg-[var(--sidebar-bg)] p-4 xl:block">
      <div className="mb-4">
        <p className="text-[10px] tracking-[0.24em] text-[var(--text-secondary)] uppercase">Navigation</p>
      </div>
      <div className="space-y-5">
        {(["core", "new"] as const).map((group) => (
          <section key={group} className="space-y-2">
            <div className="flex items-center gap-2">
              <h3 className="text-[11px] tracking-[0.22em] text-[var(--text-secondary)] uppercase">
                {group === "core" ? "기본 기능" : "새 기능"}
              </h3>
              {group === "new" ? (
                <span className="rounded-full border border-[var(--accent)] px-2 py-[2px] text-[10px] text-[var(--accent)]">
                  NEW
                </span>
              ) : null}
            </div>
            <div className="space-y-1">
              {SIDEBAR_ITEMS.filter((item) => item.group === group).map((item) => {
                const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`block rounded-md border px-3 py-2 text-sm ${
                      active
                        ? "border-[var(--accent-2)] bg-[rgba(201,168,48,0.08)] text-[var(--text-primary)]"
                        : "border-transparent text-[var(--text-secondary)] hover:border-[var(--border)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
}
