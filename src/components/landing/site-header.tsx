import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const SECTIONS = [
  { href: "#how", label: "How it works" },
  { href: "#ledger", label: "The ledger" },
  { href: "#fault", label: "Fault tags" },
] as const;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blueprint";

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-ink/5 bg-paper/60 backdrop-blur-md">
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-4 px-5 py-3 sm:px-8 lg:grid-cols-[1fr_auto_1fr]">
        <Link href="/" aria-label="BudgetBrick home" className={`w-fit rounded-md ${focusRing}`}>
          <Logo />
        </Link>
        <nav aria-label="Sections" className="hidden items-center gap-8 lg:flex">
          {SECTIONS.map((s) => (
            <a key={s.href} href={s.href} className={`rounded-sm text-sm text-ink/75 transition-colors hover:text-ink ${focusRing}`}>
              {s.label}
            </a>
          ))}
        </nav>
        <nav aria-label="Account" className="flex items-center justify-end gap-2 sm:gap-3">
          <ThemeToggle />
          <Link href="/login" className={`rounded-full px-3 py-2 text-sm font-medium text-ink hover:bg-ink/5 ${focusRing}`}>
            Sign in
          </Link>
          <Link href="/signup" className={`hidden rounded-full bg-brick px-5 py-2 text-sm font-medium text-paper transition-colors hover:bg-ink sm:inline-block ${focusRing}`}>
            Start a project
          </Link>
        </nav>
      </div>
    </header>
  );
}
