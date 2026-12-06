import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="grid-paper hidden flex-col justify-between border-r border-line p-10 lg:flex">
        <Link href="/" aria-label="BudgetBrick home" className="self-start"><Logo /></Link>
        <div className="max-w-sm">
          <p className="font-mono text-xs uppercase tracking-widest text-muted">Rule of the site</p>
          <p className="mt-3 text-2xl font-semibold leading-snug">
            No brick moves off the drawing until both of you have said yes — in writing, with a price.
          </p>
        </div>
        <p className="text-xs text-muted">Owner and contractor, one ledger.</p>
      </aside>
      <main className="flex items-center justify-center p-6">{children}</main>
    </div>
  );
}
