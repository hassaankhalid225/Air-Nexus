import { AlertTriangle, CheckCircle2, Clock, Wallet } from "lucide-react";
import type { Payment } from "@/db/schema";
import { payForItem } from "@/app/projects/actions";
import { ActionForm } from "@/components/ui/action-form";
import { SubmitButton, inputClass } from "@/components/ui/form";
import { formatDate, formatPKR } from "@/lib/format";

/**
 * Shown under verified work. Owner: "Send payment" for the item's full agreed price.
 * Both: the payment's state once sent (awaiting contractor confirmation / received).
 */
export function PayItem({
  projectId,
  kind,
  itemId,
  amount,
  payment,
  isOwner,
}: {
  projectId: string;
  kind: "milestone" | "change";
  itemId: string;
  amount: number;
  payment?: Payment;
  isOwner: boolean;
}) {
  if (payment && payment.disputedAt && !payment.confirmedAt) {
    return (
      <p className="inline-flex flex-wrap items-center gap-1.5 rounded bg-bad-soft px-2 py-1 text-xs font-medium text-bad">
        <AlertTriangle className="size-3.5" /> {formatPKR(payment.amount)} disputed by contractor — &ldquo;{payment.disputeNote}&rdquo;
        {isOwner ? " · resolve it in the Payments tab" : ""}
      </p>
    );
  }
  if (payment) {
    return payment.confirmedAt ? (
      <p className="inline-flex items-center gap-1.5 rounded bg-ok-soft px-2 py-1 text-xs font-medium text-ok">
        <CheckCircle2 className="size-3.5" /> Paid {formatPKR(payment.amount)} · received {formatDate(payment.confirmedAt)}
      </p>
    ) : (
      <p className="inline-flex items-center gap-1.5 rounded bg-warn-soft px-2 py-1 text-xs font-medium text-warn">
        <Clock className="size-3.5" /> {formatPKR(payment.amount)} sent · waiting for contractor to confirm (Payments tab)
      </p>
    );
  }
  if (!isOwner) {
    return <p className="text-xs text-muted">Verified — waiting for the owner to send {formatPKR(amount)}.</p>;
  }
  return (
    <ActionForm
      action={payForItem}
      hidden={{ projectId, kind, itemId }}
      className="grid gap-2 rounded-md border border-brick/30 bg-brick-soft/60 p-3 sm:grid-cols-[1fr_9rem_1fr_auto] sm:items-end"
    >
      <div>
        <label htmlFor={`pay-amt-${itemId}`} className="flex items-center gap-1 text-sm font-medium">
          <Wallet className="size-4 text-brick" /> Send payment (Rs)
        </label>
        <input id={`pay-amt-${itemId}`} name="amount" type="number" readOnly value={amount} aria-describedby={`pay-amt-hint-${itemId}`} className={`${inputClass} font-mono tabular bg-paper`} />
        <p id={`pay-amt-hint-${itemId}`} className="mt-1 text-xs text-muted">The full agreed price. Other amounts go in the Payments tab.</p>
      </div>
      <div>
        <label htmlFor={`pay-m-${itemId}`} className="block text-sm font-medium">Method</label>
        <select id={`pay-m-${itemId}`} name="method" defaultValue="bank" className={inputClass}>
          <option value="bank">Bank transfer</option>
          <option value="cash">Cash</option>
          <option value="cheque">Cheque</option>
        </select>
      </div>
      <div>
        <label htmlFor={`pay-r-${itemId}`} className="block text-sm font-medium">Reference <span className="font-normal text-muted">(optional)</span></label>
        <input id={`pay-r-${itemId}`} name="reference" maxLength={80} placeholder="IBFT / receipt no." className={inputClass} />
      </div>
      <SubmitButton pendingText="Sending…">Send payment</SubmitButton>
    </ActionForm>
  );
}
