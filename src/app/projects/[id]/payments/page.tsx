import { CheckCircle2, Clock } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getProjectData, getProjectForUser } from "@/lib/projects";
import { confirmPayment, recordPayment } from "@/app/projects/actions";
import { formatDate, formatPKR } from "@/lib/format";
import { ActionForm } from "@/components/ui/action-form";
import { SubmitButton, inputClass, labelClass } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Payments — BudgetBrick" };

const METHOD_LABEL = { bank: "Bank transfer", cash: "Cash", cheque: "Cheque" } as const;

export default async function PaymentsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const { project } = await getProjectForUser(id, user);
  const { payments, ledger } = await getProjectData(id);
  const isOwner = project.ownerId === user.id;
  const isContractor = project.contractorId === user.id;

  return (
    <div className="space-y-6">
      <section aria-label="Payment formula" className="rounded-lg border border-line bg-card p-5">
        <dl className="grid gap-4 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-end">
          <div>
            <dt className="text-xs text-muted">Contract total</dt>
            <dd className="font-mono tabular text-lg font-medium">{formatPKR(ledger.contractTotal)}</dd>
            <dd className="mt-0.5 font-mono tabular text-xs text-muted">
              {formatPKR(ledger.baseline)} + {formatPKR(ledger.additions)} − {formatPKR(ledger.deductions)}
            </dd>
          </div>
          <span aria-hidden className="hidden pb-5 font-mono text-muted sm:block">−</span>
          <div>
            <dt className="text-xs text-muted">Paid (confirmed)</dt>
            <dd className="font-mono tabular text-lg font-medium">{formatPKR(ledger.paidConfirmed)}</dd>
            <dd className="mt-0.5 text-xs text-muted">Only receipts the contractor confirmed</dd>
          </div>
          <span aria-hidden className="hidden pb-5 font-mono text-muted sm:block">=</span>
          <div>
            <dt className="text-xs text-muted">Net payable</dt>
            <dd className="font-mono tabular text-2xl font-semibold text-brick">{formatPKR(ledger.netPayable)}</dd>
            <dd className="mt-0.5 text-xs text-muted">Baseline + additions − deductions − paid</dd>
          </div>
        </dl>
        {ledger.paidUnconfirmed > 0 && (
          <p className="mt-4 flex items-center gap-2 rounded-md bg-warn-soft px-3 py-2 text-sm text-warn">
            <Clock className="size-4 shrink-0" />
            <span>
              <span className="font-mono tabular font-medium">{formatPKR(ledger.paidUnconfirmed)}</span> awaiting contractor confirmation — not counted yet.
            </span>
          </p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        {isOwner && (
          <section className="h-fit rounded-lg border border-line bg-card p-5">
            <h2 className="text-sm font-semibold">Record a payment</h2>
            <p className="mt-1 text-xs text-muted">It counts towards &ldquo;paid&rdquo; once the contractor confirms receipt.</p>
            <ActionForm action={recordPayment} hidden={{ projectId: project.id }} className="mt-4 space-y-3">
              <div>
                <label htmlFor="pay-amount" className={labelClass}>Amount (Rs)</label>
                <input id="pay-amount" name="amount" type="number" inputMode="numeric" min={1} step={1} required placeholder="500000" className={`${inputClass} font-mono tabular`} />
              </div>
              <div>
                <label htmlFor="pay-method" className={labelClass}>Method</label>
                <select id="pay-method" name="method" required defaultValue="bank" className={inputClass}>
                  <option value="bank">Bank transfer</option>
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>
              <div>
                <label htmlFor="pay-ref" className={labelClass}>
                  Reference <span className="font-normal text-muted">(optional)</span>
                </label>
                <input id="pay-ref" name="reference" maxLength={80} placeholder="IBFT 20831 / cheque no." className={inputClass} />
              </div>
              <div>
                <label htmlFor="pay-note" className={labelClass}>
                  Note <span className="font-normal text-muted">(optional)</span>
                </label>
                <input id="pay-note" name="note" maxLength={200} placeholder="Advance for grey structure" className={inputClass} />
              </div>
              <SubmitButton pendingText="Recording…" className="w-full">Record payment</SubmitButton>
            </ActionForm>
          </section>
        )}

        <section className={isOwner ? "" : "lg:col-span-2"}>
          <h2 className="text-sm font-semibold">Payment history</h2>
          {payments.length === 0 ? (
            <div className="grid-paper mt-3 rounded-lg border border-dashed border-line p-8 text-center">
              <p className="font-medium">No payments recorded yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
                {isOwner
                  ? "Record each transfer, cheque or cash handover here. The contractor confirms it on their phone."
                  : "When the owner records a payment, it appears here for you to confirm."}
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-card">
              {payments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="font-mono tabular text-base font-semibold">{formatPKR(p.amount)}</p>
                    <p className="mt-0.5 text-sm text-muted">
                      {formatDate(p.paidOn)} · {METHOD_LABEL[p.method]}
                      {p.reference && <> · <span className="font-mono">{p.reference}</span></>}
                    </p>
                    {p.note && <p className="mt-1 text-sm">{p.note}</p>}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {p.confirmedAt ? (
                      <Badge tone="ok">
                        <CheckCircle2 className="size-3.5" /> Confirmed {formatDate(p.confirmedAt)}
                      </Badge>
                    ) : (
                      <Badge tone="warn">
                        <Clock className="size-3.5" /> Awaiting confirmation
                      </Badge>
                    )}
                    {isContractor && !p.confirmedAt && (
                      <ActionForm
                        action={confirmPayment}
                        hidden={{ projectId: project.id, paymentId: p.id }}
                        confirm={`Confirm you received ${formatPKR(p.amount)}? This cannot be undone.`}
                      >
                        <SubmitButton variant="ok" pendingText="Confirming…">Confirm received</SubmitButton>
                      </ActionForm>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
