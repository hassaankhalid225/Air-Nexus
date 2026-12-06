import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid-paper flex min-h-screen items-center justify-center p-6">
      <div className="max-w-sm rounded-lg border border-line bg-card p-6 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-muted">Not on the drawing</p>
        <h1 className="mt-2 text-xl font-semibold">We couldn&apos;t find that page</h1>
        <p className="mt-1 text-sm text-muted">It may have been moved, or it belongs to a project you&apos;re not part of.</p>
        <Link href="/projects" className="mt-4 inline-flex h-10 items-center rounded-md bg-ink px-4 text-sm font-medium text-paper">
          Back to projects
        </Link>
      </div>
    </main>
  );
}
