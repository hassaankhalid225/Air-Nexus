import { Lock, LockOpen } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getProjectData, getProjectForUser } from "@/lib/projects";
import { CATEGORY_LABEL, CHANGE_STATUS_LABEL, isSigned } from "@/lib/domain";
import { formatDateTime, formatPKR, formatSignedPKR } from "@/lib/format";
import { decideChange, quoteChange, respondToFault } from "../../actions";
import { ActionForm } from "@/components/ui/action-form";
import { SubmitButton, inputClass } from "@/components/ui/form";
import { Badge, type Tone } from "@/components/ui/badge";
import { RaiseChangeForm } from "./raise-change-form";
import { ChangeWork } from "@/components/project/change-work";

const STATUS_TONE: Record<keyof typeof CHANGE_STATUS_LABEL, Tone> = { requested: "warn", quoted: "brick", approved: "ok", rejected: "neutral" };
const CATEGORY_TONE: Record<keyof typeof CATEGORY_LABEL, Tone> = { owner_change: "blue", contractor_error: "bad", site_condition: "warn" };
const FILTERS = ["all", "pending", "approved", "rejected"] as const;

export default async function ChangesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ filter?: string }>;
}) {
  const { id } = await params;
  const { filter: rawFilter } = await searchParams;
  const filter = FILTERS.find((f) => f === rawFilter) ?? "all";
  const user = await requireUser();
  const { project } = await getProjectForUser(id, user);
  const data = await getProjectData(id);
  const isOwner = project.ownerId === user.id;
  const signed = isSigned(project);
  const hidden = { projectId: project.id };

  const list = data.changeOrders.filter((c) =>
    filter === "all" ? true : filter === "pending" ? c.status === "requested" || c.status === "quoted" : c.status === filter,
  );
  const count = (f: (typeof FILTERS)[number]) =>
    data.changeOrders.filter((c) => (f === "all" ? true : f === "pending" ? c.status === "requested" || c.status === "quoted" : c.status === f)).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Change orders</h2>
            <p className="text-sm text-muted">Work on a change stays locked until the contractor has priced it and the owner has approved.</p>
          </div>
          <nav className="flex gap-1 rounded-md border border-line bg-card p-1 text-sm" aria-label="Filter change orders">
            {FILTERS.map((f) => (
              <a
                key={f}
                href={`?filter=${f}`}
                aria-current={filter === f ? "page" : undefined}
                className={`rounded px-2.5 py-1 capitalize ${filter === f ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}
              >
                {f} <span className="font-mono text-xs opacity-70">{count(f)}</span>
              </a>
            ))}
          </nav>
        </div>

        {list.length === 0 ? (
          <div className="grid-paper mt-4 rounded-lg border border-dashed border-line p-8 text-center text-sm text-muted">
            {data.changeOrders.length === 0 ? "No changes yet — the site is being built exactly to the signed drawing." : "Nothing in this filter."}
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {list.map((c) => {
              const unlocked = c.status === "approved";
              return (
                <li key={c.id} className="rounded-lg border border-line bg-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-muted">CO-{c.number} · {formatDateTime(c.createdAt)}</p>
                      <h3 className="mt-0.5 font-medium">{c.title}</h3>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        <Badge tone={CATEGORY_TONE[c.category]}>{CATEGORY_LABEL[c.category]}</Badge>
                        <Badge tone={STATUS_TONE[c.status]}>
                          {c.status === "requested" && c.category === "contractor_error" ? "Waiting for contractor" : CHANGE_STATUS_LABEL[c.status]}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-mono tabular text-lg font-semibold ${c.amount === null ? "text-muted" : (c.amount ?? 0) < 0 ? "text-ok" : "text-brick"}`}>
                        {c.amount === null ? "Not priced" : c.category === "contractor_error" ? "Rs 0" : formatSignedPKR(c.amount)}
                      </p>
                      {c.extraDays !== null && <p className="text-xs text-muted">+{c.extraDays} days</p>}
                      <p className={`mt-1 inline-flex items-center gap-1 text-xs ${unlocked ? "text-ok" : "text-muted"}`}>
                        {unlocked ? <LockOpen className="size-3" /> : <Lock className="size-3" />}
                        {unlocked ? "Work unlocked" : c.status === "rejected" ? "Original drawing stands" : "Work locked"}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-ink/80">{c.description}</p>
                  {c.photo && (
                    // eslint-disable-next-line @next/next/no-img-element -- stored data URL
                    <img src={c.photo} alt={`Photo for CO-${c.number}`} className="mt-2 h-24 rounded border border-line object-cover" />
                  )}
                  {c.decisionNote && <p className="mt-2 text-sm"><span className="text-muted">Owner&apos;s note:</span> {c.decisionNote}</p>}
                  {c.category === "contractor_error" && (
                    <p className="mt-2 text-xs text-bad">Built off the signed drawing — the contractor fixes this at no cost to the owner.</p>
                  )}

                  {isOwner && c.status === "requested" && c.category === "contractor_error" && (
                    <p className="mt-3 rounded-md border border-dashed border-line p-3 text-sm text-muted">
                      Sent to the contractor. They either accept and fix it at Rs 0, or contest it with a reason and a price for you to approve or reject.
                    </p>
                  )}
                  {!isOwner && c.status === "requested" && c.category === "contractor_error" && (
                    <div className="mt-3 space-y-3 rounded-md border border-bad/30 bg-bad-soft/40 p-3">
                      <p className="text-sm">
                        The owner says this was built off the signed drawing. Accept to fix it at <span className="font-mono font-semibold">Rs 0</span> — or contest it if it wasn&apos;t your mistake.
                      </p>
                      <ActionForm action={respondToFault} hidden={{ ...hidden, changeId: c.id, decision: "accept" }} className="flex flex-wrap items-end gap-2">
                        <div>
                          <label htmlFor={`fixdays-${c.id}`} className="block text-xs font-medium">Days needed to fix</label>
                          <input id={`fixdays-${c.id}`} name="extraDays" type="number" min="0" max="365" defaultValue={0} className={`${inputClass} h-9 w-28`} />
                        </div>
                        <SubmitButton variant="ok" pendingText="Accepting…">Accept &amp; fix at Rs 0</SubmitButton>
                      </ActionForm>
                      <details>
                        <summary className="cursor-pointer text-sm text-bad hover:underline">Not my error — contest it</summary>
                        <ActionForm action={respondToFault} hidden={{ ...hidden, changeId: c.id, decision: "contest" }} className="mt-2 grid gap-2 sm:grid-cols-3 sm:items-end">
                          <div>
                            <label htmlFor={`ccat-${c.id}`} className="block text-xs font-medium">It is really</label>
                            <select id={`ccat-${c.id}`} name="category" required defaultValue="" className={inputClass}>
                              <option value="" disabled>Choose…</option>
                              <option value="owner_change">{CATEGORY_LABEL.owner_change}</option>
                              <option value="site_condition">{CATEGORY_LABEL.site_condition}</option>
                            </select>
                          </div>
                          <div>
                            <label htmlFor={`camt-${c.id}`} className="block text-xs font-medium">Price (Rs)</label>
                            <input id={`camt-${c.id}`} name="amount" type="number" min="1" step="1" required placeholder="e.g. 15000" className={`${inputClass} font-mono tabular`} />
                          </div>
                          <div>
                            <label htmlFor={`cdays-${c.id}`} className="block text-xs font-medium">Extra days</label>
                            <input id={`cdays-${c.id}`} name="extraDays" type="number" min="0" max="365" required defaultValue={0} className={inputClass} />
                          </div>
                          <div className="sm:col-span-3">
                            <label htmlFor={`creason-${c.id}`} className="block text-xs font-medium">Why it isn&apos;t your error</label>
                            <textarea id={`creason-${c.id}`} name="reason" required minLength={10} maxLength={300} rows={2} placeholder="Owner asked on site on 2 Dec to move the window; drawing rev B shows the old position." className={inputClass} />
                          </div>
                          <SubmitButton variant="danger" pendingText="Sending…" className="sm:col-span-3">Contest &amp; send to owner</SubmitButton>
                        </ActionForm>
                      </details>
                    </div>
                  )}
                  {!isOwner && c.status === "requested" && c.category !== "contractor_error" && (
                    <ActionForm action={quoteChange} hidden={{ ...hidden, changeId: c.id }} className="mt-3 grid gap-2 rounded-md border border-dashed border-line p-3 sm:grid-cols-[1fr_120px_auto] sm:items-end">
                      <div>
                        <label htmlFor={`amt-${c.id}`} className="block text-sm font-medium">Price (Rs) — negative for a deduction</label>
                        <input id={`amt-${c.id}`} name="amount" type="number" step="1" required placeholder="e.g. 18000" className={inputClass} />
                      </div>
                      <div>
                        <label htmlFor={`days-${c.id}`} className="block text-sm font-medium">Extra days</label>
                        <input id={`days-${c.id}`} name="extraDays" type="number" min="0" max="365" required defaultValue={0} className={inputClass} />
                      </div>
                      <SubmitButton pendingText="Sending…">Send quote</SubmitButton>
                    </ActionForm>
                  )}
                  {isOwner && c.status === "quoted" && (
                    <ActionForm action={decideChange} hidden={{ ...hidden, changeId: c.id }} className="mt-3 grid gap-2 rounded-md border border-dashed border-line p-3">
                      <p className="text-sm">
                        {(c.amount ?? 0) < 0 ? "Approving takes " : "Approving adds "}
                        <span className="font-mono font-semibold">{c.category === "contractor_error" ? "Rs 0" : formatPKR(Math.abs(c.amount ?? 0))}</span>
                        {(c.amount ?? 0) < 0 ? " off your bill" : " to your bill"}
                        {c.extraDays ? `, plus ${c.extraDays} days on the schedule` : ""}.
                      </p>
                      <label htmlFor={`note-${c.id}`} className="sr-only">Note</label>
                      <input id={`note-${c.id}`} name="note" maxLength={300} placeholder="Note (required to reject)" className={inputClass} />
                      <div className="flex flex-wrap gap-2">
                        <SubmitButton variant="ok" name="decision" value="approve" pendingText="Saving…">Approve & unlock work</SubmitButton>
                        <SubmitButton variant="danger" name="decision" value="reject" pendingText="Saving…">Reject</SubmitButton>
                      </div>
                    </ActionForm>
                  )}
                  <ChangeWork c={c} isOwner={isOwner} projectId={project.id} payment={data.payments.find((p) => p.changeOrderId === c.id && !p.withdrawnAt)} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <aside className="space-y-4">
        <div className="rounded-lg border border-line bg-card p-4 text-sm">
          <p className="font-medium">Effect on the bill</p>
          <dl className="mt-2 space-y-1 font-mono tabular">
            <div className="flex justify-between"><dt className="font-sans text-muted">Approved additions</dt><dd>{formatPKR(data.ledger.additions)}</dd></div>
            <div className="flex justify-between"><dt className="font-sans text-muted">Approved deductions</dt><dd>{formatPKR(-data.ledger.deductions)}</dd></div>
            <div className="flex justify-between border-t border-line pt-1 font-semibold"><dt className="font-sans">Contract total now</dt><dd>{formatPKR(data.ledger.contractTotal)}</dd></div>
          </dl>
        </div>
        {signed ? (
          <RaiseChangeForm projectId={project.id} isOwner={isOwner} />
        ) : (
          <p className="rounded-lg border border-dashed border-line p-4 text-sm text-muted">Change orders open once both parties sign the baseline.</p>
        )}
      </aside>
    </div>
  );
}
