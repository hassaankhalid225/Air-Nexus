"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-sm rounded-lg border border-line bg-card p-6 text-center">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-1 text-sm text-muted">Nothing was lost — your records are safe. Try again in a moment.</p>
        <button onClick={reset} className="mt-4 inline-flex h-10 items-center rounded-md bg-ink px-4 text-sm font-medium text-paper">
          Try again
        </button>
      </div>
    </main>
  );
}
