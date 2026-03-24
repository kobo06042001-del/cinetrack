import Link from "next/link";

export default function AppFooter() {
  return (
    <footer className="mt-10 border-t border-[var(--bdr)] bg-[var(--sidebar-bg)] px-4 py-6 md:px-10">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <h2 className="font-bebas text-[18px] tracking-[0.3em] text-[var(--t1)]">CINETRACK</h2>
          <div className="flex items-center gap-1 opacity-35">
            <span className="h-[7px] w-[7px] rounded-full bg-[var(--blu)]" />
            <span className="h-0 w-0 border-b-[7px] border-l-[4px] border-r-[4px] border-b-[var(--yel)] border-l-transparent border-r-transparent" />
            <span className="h-[7px] w-[7px] bg-[var(--red)]" />
          </div>
        </div>
        <div className="flex flex-wrap gap-4 text-[9px] tracking-[0.2em] text-[var(--t2)] uppercase">
          <Link href="https://www.themoviedb.org" target="_blank" className="hover:text-[var(--accent-2)]">
            TMDB
          </Link>
          <Link href="https://www.omdbapi.com" target="_blank" className="hover:text-[var(--accent-2)]">
            OMDb
          </Link>
          <Link href="https://www.justwatch.com/kr" target="_blank" className="hover:text-[var(--accent-2)]">
            JustWatch
          </Link>
        </div>
      </div>
    </footer>
  );
}
