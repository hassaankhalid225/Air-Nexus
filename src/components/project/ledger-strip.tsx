import type { Ledger } from "@/lib/domain";
import { formatPKR } from "@/lib/format";

/** The whole bill on one line: Baseline + additions − deductions − paid = net payable. */
export function LedgerStrip({ ledger }: { ledger: Ledger }) {
  const cells = [
    { label: "Baseline contract", value: formatPKR(ledger.baseline), op: null },
    { label: "Approved additions", value: formatPKR(ledger.additions), op: "+" },
    { label: "Deductions", value: formatPKR(ledger.deductions), op: "−" },
    { label: "Paid (confirmed)", value: formatPKR(ledger.paidConfirmed), op: "−" },
  ];
  return (
    <section aria-label="Running bill" className="rounded-lg border border-line bg-card">
      <div className="grid grid-cols-2 divide-line md:grid-cols-[repeat(4,1fr)_1.2fr] md:divide-x">
        {cells.map((c) => (
          <div key={c.label} className="relative border-b border-line p-4 md:border-b-0">
            {c.op && <span className="absolute -left-2 top-4 hidden size-4 place-items-center rounded-full bg-paper font-mono text-xs text-muted md:grid">{c.op}</span>}
            <p className="text-xs text-muted">{c.label}</p>
            <p className="mt-1 font-mono tabular text-lg font-medium">{c.value}</p>
          </div>
        ))}
        <div className="col-span-2 bg-brick-soft p-4 md:col-span-1">
          <p className="text-xs font-medium text-brick">Net payable</p>
          <p className="mt-1 font-mono tabular text-2xl font-semibold text-brick">{formatPKR(ledger.netPayable)}</p>
          {ledger.paidUnconfirmed > 0 && (
            <p className="mt-1 text-xs text-muted">{formatPKR(ledger.paidUnconfirmed)} paid, awaiting contractor&apos;s confirmation</p>
          )}
        </div>
      </div>
    </section>
  );
}
