import "server-only";
import type { SessionUser } from "@/lib/auth/session";
import { listProjects } from "@/lib/projects";
import { CATEGORY_LABEL, CHANGE_STATUS_LABEL, MILESTONE_STATUS_LABEL, REVIEW_SLA_HOURS, isSigned } from "@/lib/domain";
import { formatDate, formatPKR, formatSignedPKR, hoursSince } from "@/lib/format";

export type AssistantProject = Awaited<ReturnType<typeof listProjects>>[number];

/** Everything this user is allowed to see: only projects where they are the owner or the contractor. */
export async function loadAssistantProjects(user: SessionUser, focusProjectId?: string) {
  const all = await listProjects(user);
  const focus = focusProjectId ? all.find((p) => p.project.id === focusProjectId) : undefined;
  // Put the project the user is looking at first so short answers default to it.
  return focus ? [focus, ...all.filter((p) => p !== focus)] : all;
}

/** Items that are waiting on this user's action right now. */
export function waitingOn(user: SessionUser, p: AssistantProject) {
  const isOwner = p.project.ownerId === user.id;
  const items: string[] = [];
  if (isOwner) {
    p.changeOrders.filter((c) => c.status === "quoted").forEach((c) =>
      items.push(`Approve or reject CO-${c.number} "${c.title}" (quoted ${formatSignedPKR(c.amount ?? 0)})`),
    );
    p.milestones.filter((m) => m.status === "submitted").forEach((m) => {
      const waited = m.submittedAt ? hoursSince(m.submittedAt) : 0;
      const late = waited > REVIEW_SLA_HOURS ? ` — overdue, waiting ${waited}h (limit ${REVIEW_SLA_HOURS}h)` : "";
      items.push(`Verify proof for "${m.title}"${late}`);
    });
    p.changeOrders.filter((c) => c.status === "approved" && c.workStatus === "submitted").forEach((c) =>
      items.push(`Check the contractor's photos for CO-${c.number} "${c.title}" and verify or reject the work`),
    );
    p.payments.filter((pay) => pay.disputedAt && !pay.confirmedAt && !pay.withdrawnAt).forEach((pay) =>
      items.push(`Resolve disputed payment ${formatPKR(pay.amount)} — contractor says not received: ${pay.disputeNote ?? "no reason"}`),
    );
  } else {
    p.changeOrders.filter((c) => c.status === "requested").forEach((c) =>
      items.push(
        c.category === "contractor_error"
          ? `Accept (fix at Rs 0) or contest CO-${c.number} "${c.title}" — the owner flagged it as your error`
          : `Quote CO-${c.number} "${c.title}"`,
      ),
    );
    p.changeOrders.filter((c) => c.status === "approved" && c.workStatus === "revision").forEach((c) =>
      items.push(`Fix and resend work on CO-${c.number} "${c.title}" — owner said: ${c.workRevisionNote ?? "no note"}`),
    );
    p.payments.filter((pay) => !pay.confirmedAt && !pay.disputedAt && !pay.withdrawnAt).forEach((pay) =>
      items.push(`Confirm you received ${formatPKR(pay.amount)} (${pay.method}, ${formatDate(pay.paidOn)})`),
    );
    p.milestones.filter((m) => m.status === "revision").forEach((m) =>
      items.push(`Fix and resubmit "${m.title}" — owner said: ${m.revisionNote ?? "no note"}`),
    );
  }
  return items;
}

/** Plain-text snapshot of the user's projects, read fresh from the database for every question. */
export function describeProjects(user: SessionUser, projects: AssistantProject[]) {
  if (projects.length === 0) return "This user has no projects yet.";
  return projects
    .map((p) => {
      const role = p.project.ownerId === user.id ? "owner" : "contractor";
      const l = p.ledger;
      const lines = [
        `## Project "${p.project.title}" — ${p.project.location}${p.project.plotSize ? `, ${p.project.plotSize}` : ""}`,
        `User's role: ${role}. Owner: ${p.ownerName}. Contractor: ${p.contractorName}.`,
        `Contract signed by both: ${isSigned(p.project) ? "yes" : "no"}.`,
        `Ledger: baseline ${formatPKR(l.baseline)}, approved additions ${formatPKR(l.additions)}, deductions ${formatPKR(l.deductions)}, contract total ${formatPKR(l.contractTotal)}, verified work ${formatPKR(l.verifiedWork)}, paid and confirmed ${formatPKR(l.paidConfirmed)}, paid awaiting contractor confirmation ${formatPKR(l.paidUnconfirmed)}, NET PAYABLE ${formatPKR(l.netPayable)}, open change orders ${l.pendingChanges}.`,
        "Milestones:",
        ...[...p.milestones]
          .sort((a, b) => a.position - b.position)
          .map((m) => `- ${m.position}. ${m.title}: ${formatPKR(m.amount)}, ${MILESTONE_STATUS_LABEL[m.status]}${m.revisionNote ? ` (revision note: ${m.revisionNote})` : ""}`),
        "Change orders:",
        ...(p.changeOrders.length
          ? [...p.changeOrders]
              .sort((a, b) => a.number - b.number)
              .map((c) => `- CO-${c.number} "${c.title}": ${CATEGORY_LABEL[c.category]}, ${CHANGE_STATUS_LABEL[c.status]}, ${c.amount === null ? "not priced yet" : formatSignedPKR(c.amount)}${c.extraDays ? `, +${c.extraDays} days` : ""}${c.decisionNote ? `, note: ${c.decisionNote}` : ""}`)
          : ["- none"]),
        "Payments:",
        ...(p.payments.length
          ? p.payments.map((pay) => `- ${formatPKR(pay.amount)} by ${pay.method} on ${formatDate(pay.paidOn)}, ${pay.confirmedAt ? "confirmed by contractor" : pay.withdrawnAt ? "withdrawn by owner (not counted)" : pay.disputedAt ? `DISPUTED by contractor (not received: ${pay.disputeNote})` : "awaiting contractor confirmation"}`)
          : ["- none"]),
        `Waiting on this user: ${waitingOn(user, p).join("; ") || "nothing"}.`,
      ];
      return lines.join("\n");
    })
    .join("\n\n");
}
