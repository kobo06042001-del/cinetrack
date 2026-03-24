"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const HEADER_LINKS = [
  { href: "/search", label: "검색" },
  { href: "/quiz", label: "퀴즈" },
  { href: "/director/21684", label: "감독" },
  { href: "/actor/21684", label: "배우" },
];

export default function AppHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--bdr)] bg-[var(--header-bg)] backdrop-blur-sm">
      <div className="mx-auto flex h-[58px] w-full max-w-[980px] items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-3">
          <h1 className="font-bebas text-[22px] tracking-[0.32em] leading-none">
            <span className="text-[var(--t1)]">CINE</span>
            <span className="text-[var(--yel)]">TRACK</span>
          </h1>
          <div className="hidden items-center gap-1 md:flex">
            <span className="h-[7px] w-[7px] rounded-full bg-[var(--blu)] opacity-60" />
            <span className="h-0 w-0 border-b-[7px] border-l-[4px] border-r-[4px] border-b-[var(--yel)] border-l-transparent border-r-transparent" />
            <span className="h-[7px] w-[7px] bg-[var(--red)]" />
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <nav className="hidden items-center gap-2 md:flex">
            {HEADER_LINKS.map((link) => {
              const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
              return (
                <Link
                  key={`${link.href}-${link.label}`}
                  href={link.href}
                  className={`border border-transparent px-2 py-1 text-[9px] tracking-[0.25em] text-[var(--t2)] uppercase hover:text-[var(--t1)] ${
                    isActive ? "border-[var(--bdr)] text-[var(--t1)]" : ""
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <span className="rounded-full border border-[var(--accent)] px-2 py-[1px] text-[9px] tracking-[0.2em] text-[var(--accent)] uppercase">
              NEW
            </span>
          </nav>
          <Link
            href="/watchlist"
            className="border border-[var(--bdr)] px-3 py-1 text-[10px] tracking-[0.2em] text-[var(--t2)] uppercase hover:border-[var(--yel)] hover:text-[var(--yel)]"
          >
            WISHLIST
          </Link>
        </div>
      </div>
    </header>
  );
}
