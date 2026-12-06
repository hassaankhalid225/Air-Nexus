import { formatRs } from "./format";

const BASELINE = 4_200_000;
const APPROVED_ADDITIONS = 123_000;
const DEDUCTIONS = 20_000;
const PAID = 1_850_000;
const NET_PAYABLE = BASELINE + APPROVED_ADDITIONS - DEDUCTIONS - PAID;

const ROWS = [
  { label: "Baseline contract", sign: "", amount: BASELINE },
  { label: "Approved changes", sign: "+", amount: APPROVED_ADDITIONS },
  { label: "Deductions", sign: "−", amount: DEDUCTIONS },
  { label: "Paid, confirmed by contractor", sign: "−", amount: PAID },
] as const;

export function MiniLedger() {
  return (
    <section aria-label="Sample project ledger" className="rounded-md border border-line bg-paper/90 p-5 backdrop-blur-[1px] sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">Ledger</h3>
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Sample project · 10 marla, DHA Ph-2</span>
      </div>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.label} className="border-b border-line last:border-b-0">
              <th scope="row" className="py-2 text-left font-normal text-muted">{row.label}</th>
              <td className="py-2 text-right font-mono tabular text-ink">
                {row.sign}
                {formatRs(row.amount)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-ink">
            <th scope="row" className="pt-3 text-left font-semibold text-ink">Net payable</th>
            <td className="pt-3 text-right font-mono tabular text-lg font-semibold text-brick">{formatRs(NET_PAYABLE)}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}
