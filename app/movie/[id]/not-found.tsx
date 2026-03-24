import Link from "next/link";

export default function MovieNotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold text-[var(--text-primary)]">영화를 찾을 수 없습니다</h1>
      <p className="max-w-lg text-sm text-[var(--text-secondary)]">
        잘못된 경로이거나 영화 데이터가 더 이상 제공되지 않을 수 있습니다. 홈 화면에서 다시 검색해주세요.
      </p>
      <Link
        href="/"
        className="rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
      >
        홈으로 이동
      </Link>
    </main>
  );
}
