import Link from "next/link";
import { ArrowRight, FileCheck2 } from "lucide-react";

export function FooterCta() {
  return (
    <footer className="grid-paper">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="flex flex-col gap-8 rounded-2xl border border-ink bg-paper p-6 sm:p-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <FileCheck2 className="h-6 w-6 text-blueprint" aria-hidden />
            <h2 className="mt-4 font-display text-4xl leading-[0.98] text-ink sm:text-5xl">
              End the job with a settlement both of you can sign.
            </h2>
            <p className="mt-3 leading-relaxed text-muted">
              Every quote, approval, photo and payment sits in an append-only trail. At handover you print one
              final settlement, and there is nothing left to argue about.
            </p>
          </div>
          <Link href="/signup" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-brick px-6 py-3 text-sm font-medium text-paper hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blueprint">
            Start a project <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <p className="mt-10 font-mono text-xs text-muted">BudgetBrick · Built for owners and contractors in Pakistan</p>
      </div>
    </footer>
  );
}
