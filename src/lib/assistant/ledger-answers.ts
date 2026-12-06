import "server-only";
import type { SessionUser } from "@/lib/auth/session";
import { CHANGE_STATUS_LABEL, MILESTONE_STATUS_LABEL } from "@/lib/domain";
import { formatDate, formatPKR, formatSignedPKR } from "@/lib/format";
import { waitingOn, type AssistantProject } from "./context";

/*
 * Answers the common questions straight from the ledger, without a language model.
 * Used when Grok is unavailable, so the assistant still gives real, correct numbers.
 * Understands English and Roman Urdu keywords.
 */

const TOPICS = [
  { key: "waiting", words: ["waiting", "pending on me", "my turn", "todo", "to do", "what should i", "kya karna", "mera kaam", "action"] },
  { key: "payable", words: ["payable", "owe", "balance", "due", "remaining", "baqaya", "kitna dena", "kitne paise", "net", "bill", "total"] },
  { key: "changes", words: ["change", "co-", "extra", "tabdeeli", "quote", "approve"] },
  { key: "milestones", words: ["milestone", "progress", "stage", "foundation", "plaster", "finishing", "structure", "proof", "kaam kahan"] },
  { key: "payments", words: ["payment", "paid", "paise diye", "cash", "cheque", "bank", "receive"] },
] as const;

function pickTopic(question: string) {
  const q = question.toLowerCase();
  return TOPICS.find((t) => t.words.some((w) => q.includes(w)))?.key ?? "summary";
}

export function answerFromLedger(user: SessionUser, projects: AssistantProject[], question: string) {
  if (projects.length === 0) {
    return user.role === "owner"
      ? "You don't have any projects yet. Start one from **New project** and I can track its ledger for you."
      : "You haven't been added to a project yet. Once an owner adds you, I can show its milestones and payments.";
  }
  const p = projects[0];
  const l = p.ledger;
  const head = `**${p.project.title}**`;

  switch (pickTopic(question)) {
    case "waiting": {
      const items = waitingOn(user, p);
      return items.length
        ? `${head}: waiting on you —\n${items.map((i) => `- ${i}`).join("\n")}`
        : `${head}: nothing is waiting on you right now.`;
    }
    case "payable":
      return `${head}: net payable is **${formatPKR(l.netPayable)}**.\n- Baseline ${formatPKR(l.baseline)}\n- Approved additions +${formatPKR(l.additions)}\n- Deductions −${formatPKR(l.deductions)}\n- Paid and confirmed −${formatPKR(l.paidConfirmed)}${l.paidUnconfirmed ? `\n- A further ${formatPKR(l.paidUnconfirmed)} is paid but not yet confirmed by the contractor.` : ""}`;
    case "changes":
      return p.changeOrders.length
        ? `${head} change orders:\n${[...p.changeOrders].sort((a, b) => a.number - b.number).map((c) => `- CO-${c.number} ${c.title}: ${CHANGE_STATUS_LABEL[c.status]}, ${c.amount === null ? "not priced yet" : formatSignedPKR(c.amount)}`).join("\n")}`
        : `${head} has no change orders yet.`;
    case "milestones":
      return `${head} milestones:\n${[...p.milestones].sort((a, b) => a.position - b.position).map((m) => `- ${m.title}: ${MILESTONE_STATUS_LABEL[m.status]} (${formatPKR(m.amount)})`).join("\n")}`;
    case "payments":
      return p.payments.length
        ? `${head} payments:\n${p.payments.map((pay) => `- ${formatPKR(pay.amount)} by ${pay.method} on ${formatDate(pay.paidOn)} — ${pay.confirmedAt ? "confirmed" : "awaiting confirmation"}`).join("\n")}`
        : `${head} has no payments recorded yet.`;
    default: {
      const verified = p.milestones.filter((m) => m.status === "verified").length;
      return `${head}: ${verified} of ${p.milestones.length} milestones verified, contract total ${formatPKR(l.contractTotal)}, net payable **${formatPKR(l.netPayable)}**, ${l.pendingChanges} open change order${l.pendingChanges === 1 ? "" : "s"}.${projects.length > 1 ? `\nYou have ${projects.length} projects; open one to ask about it specifically.` : ""}`;
    }
  }
}
