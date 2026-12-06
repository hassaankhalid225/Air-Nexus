import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { AuthHouse } from "@/components/auth/auth-house";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="sky relative hidden flex-col justify-between overflow-hidden border-r border-line p-10 lg:flex">
        <AuthHouse />
        {/* Soft wash so the quote stays readable over the scene. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-[var(--sky-low)] via-[var(--sky-low)]/85 to-transparent" />
        <Link href="/" aria-label="BudgetBrick home" className="relative self-start"><Logo /></Link>
        <div className="pointer-events-none relative max-w-md">
          <p className="font-mono text-xs uppercase tracking-widest text-muted">Rule of the site</p>
          <p className="mt-3 font-display text-4xl leading-tight text-ink">
            No brick moves off the drawing until both of you have said yes, <em className="text-brick">in writing, with a price.</em>
          </p>
          <p className="mt-6 text-xs text-muted">Owner and contractor, one ledger. Drag the house to turn it.</p>
        </div>
      </aside>
      <main className="flex items-center justify-center p-6">{children}</main>
    </div>
  );
}
