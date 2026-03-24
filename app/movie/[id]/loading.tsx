export default function MovieDetailLoading() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl space-y-6 px-4 py-8 md:px-6">
      <section className="grid gap-6 md:grid-cols-[280px_1fr]">
        <div className="h-[420px] animate-pulse rounded-xl bg-gray-700/50" />
        <div className="space-y-4">
          <div className="h-5 w-32 animate-pulse rounded bg-gray-700/50" />
          <div className="h-9 w-2/3 animate-pulse rounded bg-gray-700/50" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-gray-700/50" />
          <div className="h-20 w-full animate-pulse rounded bg-gray-700/50" />
          <div className="h-10 w-56 animate-pulse rounded bg-gray-700/50" />
        </div>
      </section>
      <section className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4">
        <div className="h-6 w-24 animate-pulse rounded bg-gray-700/50" />
        <div className="mt-4 grid gap-3">
          <div className="h-4 w-full animate-pulse rounded bg-gray-700/50" />
          <div className="h-4 w-full animate-pulse rounded bg-gray-700/50" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-gray-700/50" />
        </div>
      </section>
    </main>
  );
}
