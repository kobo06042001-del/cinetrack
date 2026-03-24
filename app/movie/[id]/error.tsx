"use client";

interface MovieErrorPageProps {
  reset: () => void;
}

export default function MovieErrorPage({ reset }: MovieErrorPageProps) {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold text-[var(--text-primary)]">영화 정보를 불러오지 못했습니다</h1>
      <p className="max-w-lg text-sm text-[var(--text-secondary)]">
        일시적인 네트워크 문제일 수 있습니다. 잠시 후 다시 시도해주세요.
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
      >
        다시 시도
      </button>
    </main>
  );
}
