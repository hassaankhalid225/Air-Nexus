import { CheckCircle2, Clock, FileSignature, Lock } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getProjectData, getProjectForUser } from "@/lib/projects";
import { MILESTONE_STATUS_LABEL, REVIEW_SLA_HOURS, isSigned } from "@/lib/domain";
import { formatDate, formatDateTime, formatPKR, hoursSince } from "@/lib/format";
import { reviewMilestone, signBaseline, startMilestone, submitProof } from "../actions";
import { ActionForm } from "@/components/ui/action-form";
import { SubmitButton, inputClass } from "@/components/ui/form";
import { Badge, type Tone } from "@/components/ui/badge";
import { PhotoInput } from "@/components/ui/photo-input";
import { LedgerStrip } from "@/components/project/ledger-strip";
import { PayItem } from "@/components/project/pay-item";

const STATUS_TONE: Record<keyof typeof MILESTONE_STATUS_LABEL, Tone> = {
  pending: "neutral",
  in_progress: "blue",
  submitted: "warn",
  revision: "bad",
  verified: "ok",
};

export default async function ProjectOverview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const { project, ownerName, contractorName } = await getProjectForUser(id, user);
  const data = await getProjectData(id);
  const isOwner = project.ownerId === user.id;
  const signed = isSigned(project);
  const mySignature = isOwner ? project.ownerSignedAt : project.contractorSignedAt;
  const hidden = { projectId: project.id };
  const now = new Date();

  return (
    <div className="space-y-6">
      {!signed && (
        <section className="rounded-lg border border-warn/40 bg-warn-soft p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex gap-3">
              <FileSignature className="mt-0.5 size-5 text-warn" />
              <div>
                <h2 className="font-semibold">Baseline contract — waiting for signatures</h2>
                <p className="mt-1 max-w-xl text-sm text-ink/80">
                  Both of you sign the milestones and total below. Until then no work can be started, proved or paid against.
                </p>
                <ul className="mt-2 space-y-0.5 text-sm">
                  <li>{project.ownerSignedAt ? "✓" : "○"} Owner {ownerName} {project.ownerSignedAt && <span className="text-muted">· {formatDateTime(project.ownerSignedAt)}</span>}</li>
                  <li>{project.contractorSignedAt ? "✓" : "○"} Contractor {contractorName} {project.contractorSignedAt && <span className="text-muted">· {formatDateTime(project.contractorSignedAt)}</span>}</li>
                </ul>
              </div>
            </div>
            {!mySignature && (
              <ActionForm action={signBaseline} hidden={hidden} confirm={`Sign the baseline of ${formatPKR(data.ledger.baseline)}? This is recorded in the audit trail.`}>
                <SubmitButton pendingText="Signing…">Sign baseline ({formatPKR(data.ledger.baseline)})</SubmitButton>
              </ActionForm>
            )}
          </div>
        </section>
      )}

      <LedgerStrip ledger={data.ledger} />

      <section>
        <div className="flex items-end justify-between">
          <h2 className="text-lg font-semibold">Milestones</h2>
          {signed && (
            <p className="flex items-center gap-1 text-xs text-muted">
              <Lock className="size-3.5" /> Baseline signed {formatDate(new Date(Math.max(project.ownerSignedAt?.getTime() ?? 0, project.contractorSignedAt?.getTime() ?? 0)))} — changes only through change orders
            </p>
          )}
        </div>
        <ol className="mt-3 space-y-3">
          {data.milestones.map((m) => {
            const waitingHours = m.status === "submitted" && m.submittedAt ? hoursSince(m.submittedAt, now) : 0;
            const overdue = waitingHours >= REVIEW_SLA_HOURS;
            return (
              <li key={m.id} className="rounded-lg border border-line bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line font-mono text-xs">{m.position}</span>
                    <div>
                      <h3 className="font-medium">{m.title}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <Badge tone={STATUS_TONE[m.status]}>
                          {m.status === "verified" && <CheckCircle2 className="size-3" />}
                          {MILESTONE_STATUS_LABEL[m.status]}
                        </Badge>
                        {m.status === "submitted" && (
                          <span className={`flex items-center gap-1 text-xs ${overdue ? "font-medium text-bad" : "text-muted"}`}>
                            <Clock className="size-3" />
                            {overdue
                              ? `Owner overdue — waiting ${waitingHours}h (limit ${REVIEW_SLA_HOURS}h)`
                              : `${REVIEW_SLA_HOURS - waitingHours}h left for owner to check`}
                          </span>
                        )}
                        {m.verifiedAt && <span className="text-xs text-muted">Verified {formatDate(m.verifiedAt)}</span>}
                      </div>
                    </div>
                  </div>
                  <p className="font-mono tabular text-lg font-medium">{formatPKR(m.amount)}</p>
                </div>

                {(m.proofPhoto || m.revisionNote) && (
                  <div className="mt-3 flex flex-wrap gap-4 border-t border-line pt-3 sm:pl-10">
                    {m.proofPhoto && (
                      // eslint-disable-next-line @next/next/no-img-element -- stored data URL
                      <img src={m.proofPhoto} alt={`Proof photo for ${m.title}`} className="h-28 w-44 rounded border border-line object-cover" />
                    )}
                    <div className="min-w-0 flex-1 text-sm">
                      {m.proofNote && <p><span className="text-muted">Contractor&apos;s note:</span> {m.proofNote}</p>}
                      {m.submittedAt && <p className="mt-1 text-xs text-muted">Submitted {formatDateTime(m.submittedAt)}</p>}
                      {m.revisionNote && m.status === "revision" && (
                        <p className="mt-2 rounded bg-bad-soft px-2 py-1 text-bad">Owner asked to fix: {m.revisionNote}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Actions for the person whose turn it is */}
                {signed && !isOwner && m.status === "pending" && (
                  <ActionForm action={startMilestone} hidden={{ ...hidden, milestoneId: m.id }} className="mt-3 sm:pl-10">
                    <SubmitButton variant="secondary" pendingText="Starting…">Start this milestone</SubmitButton>
                  </ActionForm>
                )}
                {signed && !isOwner && (m.status === "in_progress" || m.status === "revision") && (
                  <ActionForm action={submitProof} hidden={{ ...hidden, milestoneId: m.id }} className="mt-3 grid gap-3 rounded-md border border-dashed border-line p-3 sm:ml-10">
                    <p className="text-sm font-medium">Submit proof of work</p>
                    <PhotoInput required />
                    <div>
                      <label htmlFor={`note-${m.id}`} className="block text-sm font-medium">What was done</label>
                      <input id={`note-${m.id}`} name="note" required minLength={5} maxLength={300} placeholder="e.g. Ground floor plaster complete, conduits in walls" className={inputClass} />
                    </div>
                    <div><SubmitButton pendingText="Uploading…">Send to owner for checking</SubmitButton></div>
                  </ActionForm>
                )}
                {isOwner && m.status === "submitted" && (
                  <ActionForm action={reviewMilestone} hidden={{ ...hidden, milestoneId: m.id }} className="mt-3 grid gap-2 sm:pl-10">
                    <label htmlFor={`rev-${m.id}`} className="text-sm font-medium">Reason (needed only to request a revision)</label>
                    <input id={`rev-${m.id}`} name="note" maxLength={300} placeholder="e.g. Plaster cracked near the stair window" className={inputClass} />
                    <div className="flex flex-wrap gap-2">
                      <SubmitButton variant="ok" name="decision" value="verify" pendingText="Saving…">Verify — work is correct</SubmitButton>
                      <SubmitButton variant="danger" name="decision" value="revision" pendingText="Saving…">Request revision</SubmitButton>
                    </div>
                  </ActionForm>
                )}
                {m.status === "verified" && (
                  <div className="mt-3 sm:pl-10">
                    <PayItem projectId={project.id} kind="milestone" itemId={m.id} amount={m.amount} payment={data.payments.find((p) => p.milestoneId === m.id && !p.withdrawnAt)} isOwner={isOwner} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
