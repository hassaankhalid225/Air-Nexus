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
  { key: "total", words: ["total", "price", "cost", "kul", "kitny", "kitni", "kitna", "contract", "qeemat", "keemat", "budget"] },
  { key: "payable", words: ["payable", "owe", "balance", "due", "remaining", "baqaya", "dena", "net", "bill", "paise", "pesy", "pese", "rupay"] },
  { key: "payments", words: ["payment", "paid", "paise diye", "cash", "cheque", "bank", "receive", "method", "pay"] },
  { key: "changes", words: ["change", "co-", "extra", "tabdeeli", "quote", "approve", "reject"] },
  { key: "milestones", words: ["milestone", "progress", "stage", "foundation", "plaster", "finishing", "structure", "proof", "kaam kahan", "verify"] },
  { key: "summary", words: ["project", "house", "ghar", "summary", "status", "overview", "report", "hal", "update", "detail", "salam", "salaam", "hello", "hi ", "help"] },
] as const;

const OFF_TOPIC =
  "I can only answer questions about your BudgetBrick projects: the bill, milestones, change orders and payments. Main sirf aapke project ke data ke baare mein jawab de sakta hoon.";

function pickTopic(question: string) {
  const q = ` ${question.toLowerCase()} `;
  return TOPICS.find((t) => t.words.some((w) => q.includes(w)))?.key ?? null;
}

const STOP_WORDS = new Set(["the", "to", "ka", "ki", "ke", "ko", "jo", "wo", "hain", "hai", "h", "ma", "mein", "me", "is", "a", "of", "and", "my", "mery", "mere", "mera", "kya", "gye", "gaye", "ho", "add", "change", "order"]);

/** Finds a change order the question is about, by "CO-3" or by words from its title. */
function findChangeOrder(p: AssistantProject, question: string) {
  const q = question.toLowerCase();
  const byNumber = q.match(/co-?\s*(\d+)/);
  if (byNumber) return p.changeOrders.filter((c) => c.number === Number(byNumber[1]));
  const words = new Set(q.split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP_WORDS.has(w)));
  const scored = p.changeOrders
    .map((c) => {
      const titleWords = c.title.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP_WORDS.has(w));
      const hits = titleWords.filter((w) => words.has(w)).length;
      return { c, hits, score: titleWords.length ? hits / titleWords.length : 0 };
    })
    .filter((x) => x.hits >= 2 || (x.hits >= 1 && x.score >= 0.5));
  const best = Math.max(0, ...scored.map((x) => x.hits));
  return scored.filter((x) => x.hits === best).map((x) => x.c);
}

function describeChangeInBill(c: AssistantProject["changeOrders"][number]) {
  const amount = c.amount === null ? "not priced yet" : formatSignedPKR(c.amount);
  const verdict =
    c.status === "approved"
      ? `**included in the bill** (${amount})`
      : c.status === "rejected"
        ? `**not in the bill**: it was rejected${c.decisionNote ? ` (${c.decisionNote})` : ""}`
        : c.status === "quoted"
          ? `**not in the bill yet**: quoted ${amount}, waiting for the owner's approval`
          : "**not in the bill yet**: waiting for the contractor's quote";
  return `- CO-${c.number} "${c.title}": ${verdict}`;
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

  const topic = pickTopic(question);
  const matchedChanges = findChangeOrder(p, question);
  if (matchedChanges.length) {
    return `${head}:\n${matchedChanges.map(describeChangeInBill).join("\n")}\nApproved changes total +${formatPKR(l.additions)}; contract total is now ${formatPKR(l.contractTotal)}.`;
  }
  if (!topic) return OFF_TOPIC;

  switch (topic) {
    case "waiting": {
      const items = waitingOn(user, p);
      return items.length
        ? `${head}: waiting on you —\n${items.map((i) => `- ${i}`).join("\n")}`
        : `${head}: nothing is waiting on you right now.`;
    }
    case "total":
      return `${head}: total contract price is **${formatPKR(l.contractTotal)}** (baseline ${formatPKR(l.baseline)} + approved changes ${formatPKR(l.additions)} − deductions ${formatPKR(l.deductions)}).
Paid and confirmed so far ${formatPKR(l.paidConfirmed)}, so **${formatPKR(l.netPayable)}** is still payable.`;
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
        ? `${head} payments (recorded on the Payments tab, by bank, cash or cheque):\n${p.payments.map((pay) => `- ${formatPKR(pay.amount)} by ${pay.method} on ${formatDate(pay.paidOn)} — ${pay.withdrawnAt ? "withdrawn by owner, not counted" : pay.confirmedAt ? "confirmed" : pay.disputedAt ? `disputed by contractor: ${pay.disputeNote ?? "no reason given"}` : "awaiting confirmation"}`).join("\n")}`
        : `${head} has no payments recorded yet. The owner records them on the Payments tab (bank, cash or cheque) and the contractor confirms receipt.`;
    default: {
      const verified = p.milestones.filter((m) => m.status === "verified").length;
      return `${head}: ${verified} of ${p.milestones.length} milestones verified, contract total ${formatPKR(l.contractTotal)}, net payable **${formatPKR(l.netPayable)}**, ${l.pendingChanges} open change order${l.pendingChanges === 1 ? "" : "s"}.${projects.length > 1 ? `\nYou have ${projects.length} projects; open one to ask about it specifically.` : ""}`;
    }
  }
}
