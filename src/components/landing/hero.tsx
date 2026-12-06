import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ChangeOrderCard } from "./change-order-card";
import { MiniLedger } from "./mini-ledger";

export function Hero() {
  return (
    <section className="grid-paper border-b border-line">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-16 lg:py-24">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-blueprint">Contracts for building a house</p>
          <h1 className="mt-4 text-5xl font-semibold leading-[1.02] tracking-tight text-ink sm:text-6xl lg:text-7xl">
            The wall moved.
            <br />
            <span className="text-brick">Who pays?</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
            BudgetBrick puts the owner and the thekedar on one signed baseline. Every change gets a price,
            a reason and two approvals before a single brick moves, so the final bill is never a surprise.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/signup" className="inline-flex items-center gap-2 rounded-md bg-ink px-5 py-3 text-sm font-medium text-paper hover:bg-brick focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blueprint">
              Start a project <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href="/login" className="rounded-md border border-line bg-card px-5 py-3 text-sm font-medium text-ink hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blueprint">
              I already have one
            </Link>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="relative z-10 lg:mr-10 lg:-rotate-1">
            <ChangeOrderCard />
          </div>
          <div className="relative -mt-3 ml-6 sm:ml-12 lg:-mt-6 lg:ml-24">
            <MiniLedger />
          </div>
        </div>
      </div>
    </section>
  );
}
