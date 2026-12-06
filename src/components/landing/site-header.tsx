import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-ink">
          <span aria-hidden className="grid h-7 w-7 place-items-center rounded-sm border border-blueprint font-mono text-xs text-blueprint">
            AN
          </span>
          Air-Nexus
        </Link>
        <nav aria-label="Account" className="flex items-center gap-2 sm:gap-4">
          <Link href="/login" className="rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blueprint">
            Sign in
          </Link>
          <Link href="/signup" className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-paper hover:bg-brick focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blueprint">
            Start a project
          </Link>
        </nav>
      </div>
    </header>
  );
}
