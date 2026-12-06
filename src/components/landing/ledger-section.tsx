import { ChangeOrderCard } from "./change-order-card";
import { MiniLedger } from "./mini-ledger";

export function LedgerSection() {
  return (
    <section id="ledger" aria-labelledby="ledger-heading" className="grid-paper scroll-mt-20 border-b border-line">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16 lg:py-28">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-brick">The ledger</p>
          <h2 id="ledger-heading" className="mt-4 font-display text-5xl leading-[0.95] text-ink sm:text-6xl">
            One bill <em className="text-brick">nobody</em> argues with.
          </h2>
          <p className="mt-6 max-w-md leading-relaxed text-muted">
            Net payable is always Baseline + approved changes − deductions − paid. A change only reaches the
            bill once both locks are open: the contractor quoted it and the owner approved it.
          </p>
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
