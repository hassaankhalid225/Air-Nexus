import { AlertTriangle, CheckCircle2, Clock, Undo2 } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getProjectData, getProjectForUser } from "@/lib/projects";
import { confirmPayment, disputePayment, recordPayment, resolveDispute } from "@/app/projects/actions";
import { formatDate, formatPKR } from "@/lib/format";
import { contractRemaining, isSigned } from "@/lib/domain";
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
  const stillOwed = Math.max(contractRemaining(ledger), 0);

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
        {ledger.paidDisputed > 0 && (
          <p className="mt-2 flex items-center gap-2 rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              <span className="font-mono tabular font-medium">{formatPKR(ledger.paidDisputed)}</span> disputed — the contractor says it never arrived. Not counted as paid.
            </span>
          </p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        {isOwner && (
          <section className="h-fit rounded-lg border border-line bg-card p-5">
            <h2 className="text-sm font-semibold">Record a payment</h2>
            <p className="mt-1 text-xs text-muted">It counts towards &ldquo;paid&rdquo; once the contractor confirms receipt.</p>
            {!isSigned(project) ? (
              <p className="mt-4 rounded-md bg-warn-soft px-3 py-2 text-sm text-warn">Both parties sign the baseline first — then payments can be recorded.</p>
            ) : stillOwed === 0 ? (
              <p className="mt-4 rounded-md bg-ok-soft px-3 py-2 text-sm text-ok">The full contract total is covered by payments already sent.</p>
            ) : (
            <ActionForm action={recordPayment} hidden={{ projectId: project.id }} className="mt-4 space-y-3">
              <div>
                <label htmlFor="pay-amount" className={labelClass}>Amount (Rs)</label>
                <input id="pay-amount" name="amount" type="number" inputMode="numeric" min={1} max={stillOwed} step={1} required placeholder="500000" aria-describedby="pay-amount-hint" className={`${inputClass} font-mono tabular`} />
                <p id="pay-amount-hint" className="mt-1 text-xs text-muted">Up to {formatPKR(stillOwed)} still owed, counting payments already sent.</p>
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
            )}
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
              {payments.map((p) => {
                const withdrawn = !!p.withdrawnAt;
                const disputed = !!p.disputedAt && !p.confirmedAt && !withdrawn;
                const open = !p.confirmedAt && !withdrawn;
                return (
                <li key={p.id} className={`flex flex-wrap items-start justify-between gap-3 p-4 ${withdrawn ? "opacity-60" : ""}`}>
                  <div className="min-w-0">
                    <p className={`font-mono tabular text-base font-semibold ${withdrawn ? "line-through" : ""}`}>{formatPKR(p.amount)}</p>
                    <p className="mt-0.5 text-sm text-muted">
                      {formatDate(p.paidOn)} · {METHOD_LABEL[p.method]}
                      {p.reference && <> · <span className="font-mono">{p.reference}</span></>}
                    </p>
                    {p.note && <p className="mt-1 text-sm">{p.note}</p>}
                    {disputed && (
                      <p className="mt-2 rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
                        <span className="font-medium">Contractor: not received</span> — &ldquo;{p.disputeNote}&rdquo;
                        <span className="block text-xs opacity-80">Raised {formatDate(p.disputedAt!)}</span>
                      </p>
                    )}
                    {withdrawn && p.disputeNote && (
                      <p className="mt-1 text-xs text-muted">Withdrawn after dispute: &ldquo;{p.disputeNote}&rdquo;</p>
                    )}
                    {isOwner && disputed && (
                      <div className="mt-3 flex flex-wrap items-end gap-2">
                        <ActionForm action={resolveDispute} hidden={{ projectId: project.id, paymentId: p.id, decision: "resend" }} className="flex flex-wrap items-end gap-2">
                          <div>
                            <label htmlFor={`proof-${p.id}`} className="block text-xs font-medium">Proof (new reference / receipt no.)</label>
                            <input id={`proof-${p.id}`} name="proof" required minLength={3} maxLength={80} placeholder="IBFT 99120" className={`${inputClass} h-9 w-48`} />
                          </div>
                          <SubmitButton pendingText="Sending…">Resend for confirmation</SubmitButton>
                        </ActionForm>
                        <ActionForm
                          action={resolveDispute}
                          hidden={{ projectId: project.id, paymentId: p.id, decision: "withdraw" }}
                          confirm={`Withdraw this ${formatPKR(p.amount)} payment? It will never count as paid. You can send a new one later.`}
                        >
                          <SubmitButton variant="danger" pendingText="Withdrawing…">
                            <Undo2 className="size-4" /> Withdraw
                          </SubmitButton>
                        </ActionForm>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {p.confirmedAt ? (
                      <Badge tone="ok">
                        <CheckCircle2 className="size-3.5" /> Confirmed {formatDate(p.confirmedAt)}
                      </Badge>
                    ) : withdrawn ? (
                      <Badge tone="neutral">
                        <Undo2 className="size-3.5" /> Withdrawn {formatDate(p.withdrawnAt!)}
                      </Badge>
                    ) : disputed ? (
                      <Badge tone="bad">
                        <AlertTriangle className="size-3.5" /> Disputed by contractor
                      </Badge>
                    ) : (
                      <Badge tone="warn">
                        <Clock className="size-3.5" /> Awaiting confirmation
                      </Badge>
                    )}
                    {isContractor && open && (
                      <ActionForm
                        action={confirmPayment}
                        hidden={{ projectId: project.id, paymentId: p.id }}
                        confirm={`Confirm you received ${formatPKR(p.amount)}? This cannot be undone.`}
                      >
                        <SubmitButton variant="ok" pendingText="Confirming…">Confirm received</SubmitButton>
                      </ActionForm>
                    )}
                    {isContractor && open && !disputed && (
                      <details className="w-64 text-right">
                        <summary className="cursor-pointer text-sm text-bad hover:underline">Not received?</summary>
                        <ActionForm action={disputePayment} hidden={{ projectId: project.id, paymentId: p.id }} className="mt-2 space-y-2 text-left">
                          <label htmlFor={`why-${p.id}`} className="block text-xs font-medium">What&apos;s wrong?</label>
                          <textarea id={`why-${p.id}`} name="reason" required minLength={5} maxLength={300} rows={2} placeholder="No transfer in my account; reference doesn't match." className={inputClass} />
                          <SubmitButton variant="danger" pendingText="Sending…" className="w-full">Mark as not received</SubmitButton>
                        </ActionForm>
                      </details>
                    )}
                  </div>
                </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
