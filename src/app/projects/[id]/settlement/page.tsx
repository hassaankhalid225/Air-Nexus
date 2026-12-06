import type { Payment } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { getProjectData, getProjectForUser } from "@/lib/projects";
import { CATEGORY_LABEL, CHANGE_STATUS_LABEL, MILESTONE_STATUS_LABEL } from "@/lib/domain";
import { formatDate, formatPKR, formatSignedPKR } from "@/lib/format";
import { PrintButton } from "./print-button";

export const metadata = { title: "Final settlement — BudgetBrick" };

const METHOD_LABEL = { bank: "Bank transfer", cash: "Cash", cheque: "Cheque" } as const;
const th = "border-b border-ink/30 py-2 pr-3 text-left text-xs font-medium uppercase tracking-wide text-muted";
const td = "border-b border-line py-2 pr-3 align-top";
const num = "font-mono tabular text-right whitespace-nowrap";

function receiptLabel(p: Payment) {
  if (p.confirmedAt) return `Confirmed ${formatDate(p.confirmedAt)}`;
  if (p.withdrawnAt) return `Withdrawn by owner ${formatDate(p.withdrawnAt)} — not counted`;
  if (p.disputedAt) return `Disputed — contractor says not received${p.disputeNote ? ` ("${p.disputeNote}")` : ""} — not counted`;
  return "Awaiting contractor confirmation — not counted";
}

export default async function SettlementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const { project, ownerName, contractorName } = await getProjectForUser(id, user);
  const { milestones, changeOrders, payments, ledger } = await getProjectData(id);
  const changes = [...changeOrders].sort((a, b) => a.number - b.number);
  const pays = [...payments].sort((a, b) => a.paidOn.getTime() - b.paidOn.getTime());

  return (
    <article className="mx-auto max-w-4xl rounded-lg border border-line bg-card p-6 text-sm print:max-w-none print:border-0 print:p-0 sm:p-10">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-ink pb-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted">Final settlement statement</p>
          <h2 className="mt-1 text-2xl font-semibold">{project.title}</h2>
          <p className="mt-1 text-muted">
            {project.location}
            {project.plotSize && ` · ${project.plotSize}`}
          </p>
        </div>
        <PrintButton />
      </header>

      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <dt className="text-xs text-muted">Owner</dt>
          <dd className="font-medium">{ownerName}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Contractor</dt>
          <dd className="font-medium">{contractorName}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Generated</dt>
          <dd className="font-medium">{formatDate(new Date())}</dd>
        </div>
      </dl>

      <section className="mt-8 break-inside-avoid">
        <h3 className="font-semibold">1. Baseline milestones</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={th}>#</th>
                <th className={th}>Milestone</th>
                <th className={th}>Status</th>
                <th className={`${th} text-right`}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {milestones.map((m) => (
                <tr key={m.id}>
                  <td className={`${td} font-mono text-muted`}>{m.position}</td>
                  <td className={td}>{m.title}</td>
                  <td className={td}>{MILESTONE_STATUS_LABEL[m.status]}</td>
                  <td className={`${td} ${num}`}>{formatPKR(m.amount)}</td>
                </tr>
              ))}
              <tr>
                <td colSpan={3} className="py-2 pr-3 font-medium">Baseline</td>
                <td className={`py-2 pr-3 font-semibold ${num}`}>{formatPKR(ledger.baseline)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8 break-inside-avoid">
        <h3 className="font-semibold">2. Change orders</h3>
        {changes.length === 0 ? (
          <p className="mt-2 text-muted">No change orders — the baseline drawing was built as signed.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={th}>No.</th>
                  <th className={th}>Change</th>
                  <th className={th}>Category</th>
                  <th className={th}>Status</th>
                  <th className={`${th} text-right`}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {changes.map((c) => {
                  const counted = c.status === "approved";
                  return (
                    <tr key={c.id} className={counted ? "" : "text-muted"}>
                      <td className={`${td} font-mono`}>CO-{c.number}</td>
                      <td className={td}>{c.title}</td>
                      <td className={td}>{CATEGORY_LABEL[c.category]}</td>
                      <td className={td}>{CHANGE_STATUS_LABEL[c.status]}</td>
                      <td className={`${td} ${num}`}>
                        {counted ? formatSignedPKR(c.amount ?? 0) : <span className="font-sans text-xs">not counted</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-8 break-inside-avoid">
        <h3 className="font-semibold">3. Payments</h3>
        {pays.length === 0 ? (
          <p className="mt-2 text-muted">No payments recorded.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={th}>Date</th>
                  <th className={th}>Method</th>
                  <th className={th}>Reference</th>
                  <th className={th}>For / note</th>
                  <th className={th}>Receipt</th>
                  <th className={`${th} text-right`}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {pays.map((p) => (
                  <tr key={p.id} className={p.confirmedAt ? "" : "text-muted"}>
                    <td className={`${td} whitespace-nowrap`}>{formatDate(p.paidOn)}</td>
                    <td className={td}>{METHOD_LABEL[p.method]}</td>
                    <td className={`${td} font-mono`}>{p.reference ?? "—"}</td>
                    <td className={td}>{p.note ?? "—"}</td>
                    <td className={td}>{receiptLabel(p)}</td>
                    <td className={`${td} ${num} ${p.withdrawnAt ? "line-through" : ""}`}>{formatPKR(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-8 break-inside-avoid border-t-2 border-ink pt-4" aria-label="Totals">
        <dl className="ml-auto max-w-sm space-y-1.5">
          <div className="flex justify-between gap-4">
            <dt>Baseline</dt>
            <dd className={num}>{formatPKR(ledger.baseline)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>+ Approved additions</dt>
            <dd className={num}>{formatPKR(ledger.additions)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>− Deductions</dt>
            <dd className={num}>{formatPKR(ledger.deductions)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-line pt-1.5 font-medium">
            <dt>= Contract total</dt>
            <dd className={num}>{formatPKR(ledger.contractTotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>− Total paid (confirmed)</dt>
            <dd className={num}>{formatPKR(ledger.paidConfirmed)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t-2 border-ink pt-2 text-base font-semibold">
            <dt>Net payable</dt>
            <dd className={`${num} text-brick print:text-ink`}>{formatPKR(ledger.netPayable)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-right text-xs text-muted">
          Net payable = (Baseline + Approved additions − Deductions) − Total paid
        </p>
      </section>

      <section className="mt-16 grid break-inside-avoid gap-10 sm:grid-cols-2 print:grid-cols-2">
        {[
          { role: "Owner", name: ownerName },
          { role: "Contractor", name: contractorName },
        ].map((s) => (
          <div key={s.role}>
            <div className="h-12 border-b border-ink" />
            <p className="mt-2 font-medium">{s.name}</p>
            <p className="text-xs text-muted">{s.role} · signature &amp; date</p>
          </div>
        ))}
      </section>
    </article>
  );
}
