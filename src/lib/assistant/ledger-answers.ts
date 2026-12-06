import "server-only";
import type { SessionUser } from "@/lib/auth/session";
import { MILESTONE_STATUS_LABEL, changeStatusLabel, isSigned } from "@/lib/domain";
import { formatDate, formatPKR, formatSignedPKR } from "@/lib/format";
import { waitingOn, type AssistantProject } from "./context";

/*
 * Answers questions straight from the ledger, without a language model.
 * Used when Grok is unavailable, so the assistant still gives real, correct numbers.
 * Understands English and Roman Urdu. Every answer has the same shape:
 *   **Project — Topic**, a few bullets, then where to act in the app.
 */

type Intent =
  | "greeting"
  | "projects"
  | "remaining"
  | "waiting"
  | "payable"
  | "total"
  | "payments"
  | "changes"
  | "milestones"
  | "summary";

// strong words score 1, weak words 0.5, phrases 1.5. On a tie the earlier intent wins.
const INTENTS: { key: Intent; strong: string[]; weak?: string[]; phrases?: string[] }[] = [
  { key: "greeting", strong: ["salam", "salaam", "aoa", "hello", "hi", "hey", "assalam"] },
  { key: "projects", strong: ["running", "active", "chal", "chalu", "chalta", "konsa", "kaunsa", "list", "dikhao"], weak: ["which", "kaun", "all", "project", "projects", "saray", "sare", "sab"] },
  { key: "remaining", strong: ["rhta", "rehta", "rahta", "rehti", "rhti", "baqi", "baki", "left", "complete", "completed", "khatam", "mukammal", "finish", "finished", "done"], weak: ["kam", "kaam", "work", "remaining"] },
  { key: "waiting", strong: ["todo", "turn", "karna", "krna", "action", "waiting"], phrases: ["mera kaam", "mera kam", "my turn", "to do", "what should i", "kya karna", "kya krna", "pending on me"] },
  { key: "payable", strong: ["payable", "owe", "balance", "due", "baqaya", "bakaya", "dena", "dene", "net", "bill"], weak: ["kitna", "kitne", "kitny", "kitni", "remaining", "paise", "pesy", "pese", "rupay"] },
  { key: "total", strong: ["total", "price", "cost", "kul", "contract", "qeemat", "keemat", "budget"], weak: ["kitna", "kitny", "kitni"] },
  { key: "payments", strong: ["payment", "payments", "paid", "cash", "cheque", "bank", "receive", "received", "mili", "mile", "transfer", "dispute", "disputed", "withdraw", "withdrawn"], weak: ["pay"] },
  { key: "changes", strong: ["change", "changes", "co", "extra", "tabdeeli", "quote", "quoted", "approve", "approved", "reject", "rejected"] },
  { key: "milestones", strong: ["milestone", "milestones", "progress", "stage", "foundation", "plaster", "finishing", "structure", "proof", "verify", "verified"] },
  { key: "summary", strong: ["summary", "status", "overview", "report", "hal", "update", "detail", "details", "batao", "bataen"], weak: ["house", "ghar", "project"] },
];

const tokenize = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

function detectIntent(question: string): Intent | null {
  const tokens = tokenize(question);
  const padded = ` ${tokens.join(" ")} `;
  const words = new Set(tokens);
  let best: { key: Intent; score: number } | null = null;
  for (const intent of INTENTS) {
    let score = 0;
    intent.strong.forEach((w) => {
      if (words.has(w)) score += 1;
    });
    intent.weak?.forEach((w) => {
      if (words.has(w)) score += 0.5;
    });
    intent.phrases?.forEach((p) => {
      if (padded.includes(` ${p} `)) score += 1.5;
    });
    if (score > 0 && (!best || score > best.score)) best = { key: intent.key, score };
  }
  return best?.key ?? null;
}

const STOP_WORDS = new Set(["the", "to", "ka", "ki", "ke", "ko", "jo", "wo", "hain", "hai", "h", "ma", "mein", "me", "is", "a", "of", "and", "my", "mery", "mere", "mera", "kya", "gye", "gaye", "ho", "add", "change", "order", "project", "house", "no"]);
const meaningful = (text: string) => tokenize(text).filter((w) => w.length > 1 && !STOP_WORDS.has(w));

/** A project named in the question, e.g. "house 12 ka bill". */
function findNamedProject(projects: AssistantProject[], question: string) {
  const words = new Set(tokenize(question));
  return projects.find((p) => {
    const title = tokenize(p.project.title);
    return title.length > 0 && title.every((w) => words.has(w));
  });
}

const ALL_WORDS = new Set(["all", "sare", "saray", "sary", "sab", "sabhi", "tamam", "every", "projects", "har"]);

/** Finds a change order the question is about, by "CO-3" or by words from its title. */
function findChangeOrders(p: AssistantProject, question: string) {
  const byNumber = question.toLowerCase().match(/\bco-?\s*(\d+)/);
  if (byNumber) return p.changeOrders.filter((c) => c.number === Number(byNumber[1]));
  const words = new Set(meaningful(question));
  const scored = p.changeOrders
    .map((c) => {
      const titleWords = meaningful(c.title);
      const hits = titleWords.filter((w) => words.has(w)).length;
      return { c, hits, score: titleWords.length ? hits / titleWords.length : 0 };
    })
    .filter((x) => x.hits >= 2 || (x.hits >= 1 && x.score >= 0.5));
  const best = Math.max(0, ...scored.map((x) => x.hits));
  return scored.filter((x) => x.hits === best).map((x) => x.c);
}

type Change = AssistantProject["changeOrders"][number];
type Pay = AssistantProject["payments"][number];

const WORK_LABEL: Record<Change["workStatus"], string> = {
  not_started: "work not started",
  submitted: "work done, waiting for owner to verify",
  revision: "owner asked for a fix",
  verified: "work verified",
};

function paymentState(pay: Pay) {
  if (pay.withdrawnAt) return "withdrawn by owner, not counted";
  if (pay.confirmedAt) return `confirmed ${formatDate(pay.confirmedAt)}`;
  if (pay.disputedAt) return `**disputed** by contractor: ${pay.disputeNote ?? "no reason given"}`;
  return "awaiting contractor confirmation";
}

function projectStage(p: AssistantProject) {
  if (!isSigned(p.project)) return "waiting for both signatures";
  const verified = p.milestones.filter((m) => m.status === "verified").length;
  if (p.milestones.length > 0 && verified === p.milestones.length) return "all milestones verified";
  if (p.milestones.every((m) => m.status === "pending")) return "not started";
  return "in progress";
}

const block = (title: string, lines: string[], next?: string) =>
  [`**${title}**`, ...lines.map((l) => `- ${l}`), ...(next ? [next] : [])].join("\n");

const OFF_TOPIC = block(
  "I can only help with your BudgetBrick projects",
  ["Bill and net payable", "Milestones and remaining work", "Change orders", "Payments and disputes"],
  'Main sirf aapke project ke data ke baare mein jawab de sakta hoon. Try: "Kitna baqaya hai?"',
);

function describeChange(c: Change) {
  const amount = c.amount === null ? "not priced yet" : formatSignedPKR(c.amount);
  const inBill =
    c.status === "approved"
      ? `**included in the bill** (${amount}), ${WORK_LABEL[c.workStatus]}`
      : c.status === "rejected"
        ? `**not in the bill**, rejected${c.decisionNote ? `: ${c.decisionNote}` : ""}`
        : c.status === "quoted"
          ? `**not in the bill yet**: quoted ${amount}, waiting for the owner's approval`
          : c.category === "contractor_error"
            ? "**not in the bill**: the owner flagged it as the contractor's error — waiting for the contractor to accept the fix at Rs 0 or contest it"
            : "**not in the bill yet**: waiting for the contractor's quote";
  return `CO-${c.number} "${c.title}": ${inBill}`;
}

function remainingWork(p: AssistantProject) {
  const l = p.ledger;
  const name = p.project.title;
  const openMilestones = [...p.milestones].sort((a, b) => a.position - b.position).filter((m) => m.status !== "verified");
  const openChangeWork = p.changeOrders.filter((c) => c.status === "approved" && c.workStatus !== "verified");
  const waitingChanges = p.changeOrders.filter((c) => c.status === "requested" || c.status === "quoted");
  if (!openMilestones.length && !openChangeWork.length && !waitingChanges.length) {
    return block(`${name} — remaining work`, ["All milestones and approved changes are verified. Nothing is left to build."], `Still payable: ${formatPKR(l.netPayable)}. See the **Settlement** tab.`);
  }
  return block(
    `${name} — remaining work`,
    [
      ...openMilestones.map((m) => `${m.title}: ${MILESTONE_STATUS_LABEL[m.status]} (${formatPKR(m.amount)})`),
      ...openChangeWork.map((c) => `CO-${c.number} ${c.title}: ${WORK_LABEL[c.workStatus]}`),
      ...waitingChanges.map((c) => `CO-${c.number} ${c.title}: ${changeStatusLabel(c)}`),
    ],
    `${p.milestones.length - openMilestones.length} of ${p.milestones.length} milestones verified · still payable ${formatPKR(l.netPayable)}.`,
  );
}

export function answerFromLedger(
  user: SessionUser,
  projects: AssistantProject[],
  question: string,
  focusProjectId?: string,
) {
  if (projects.length === 0) {
    return user.role === "owner"
      ? block("No projects yet", ["Start one from **New project** and I will track its ledger."])
      : block("No projects yet", ["Once an owner adds you to a project, I can show its milestones and payments."]);
  }

  const intent = detectIntent(question);

  if (intent === "greeting") {
    return block(
      `Salaam ${user.name.split(" ")[0]}`,
      [`${projects.length} project${projects.length === 1 ? "" : "s"} on your account`, "Ask about the bill, remaining work, change orders or payments"],
      'e.g. "Kitna baqaya hai?" or "Kaam kitna rehta hai?"',
    );
  }
  if (intent === "projects") {
    return block(
      `Your projects (${projects.length})`,
      projects.map((x) => {
        const done = x.milestones.filter((m) => m.status === "verified").length;
        return `**${x.project.title}**, ${x.project.location}: ${projectStage(x)}, ${done}/${x.milestones.length} milestones verified, net payable ${formatPKR(x.ledger.netPayable)}`;
      }),
      projects.length > 1 ? "Open a project to ask about it in detail." : undefined,
    );
  }

  // Scope: a project named in the question, else the open project, else every project.
  const named = findNamedProject(projects, question);
  const focused = focusProjectId ? projects.find((x) => x.project.id === focusProjectId) : undefined;
  const wantsAll = tokenize(question).some((w) => ALL_WORDS.has(w));
  const scope = named ? [named] : focused && !wantsAll ? [focused] : projects;

  // A specific change order beats a generic topic ("CO-4 bill mein hai?").
  const changeHits = scope.flatMap((x) => findChangeOrders(x, question).map((c) => ({ x, c })));
  if (changeHits.length) {
    return scope
      .filter((x) => changeHits.some((h) => h.x === x))
      .map((x) =>
        block(
          `${x.project.title} — change order`,
          changeHits.filter((h) => h.x === x).map((h) => describeChange(h.c)),
          `Contract total now ${formatPKR(x.ledger.contractTotal)} (approved changes +${formatPKR(x.ledger.additions)}).`,
        ),
      )
      .join("\n\n");
  }
  if (!intent) return OFF_TOPIC;

  const answers = scope.map((x) => answerForProject(user, x, intent)).join("\n\n");
  if (scope.length > 1 && (intent === "payable" || intent === "total" || intent === "summary")) {
    const sum = (pick: (x: AssistantProject) => number) => formatPKR(scope.reduce((t, x) => t + pick(x), 0));
    return `${answers}\n\n${block(`All ${scope.length} projects`, [
      `Contract total: ${sum((x) => x.ledger.contractTotal)}`,
      `Paid and confirmed: ${sum((x) => x.ledger.paidConfirmed)}`,
      `**Net payable: ${sum((x) => x.ledger.netPayable)}**`,
    ])}`;
  }
  return answers;
}

function answerForProject(user: SessionUser, p: AssistantProject, intent: Intent) {
  const l = p.ledger;
  const name = p.project.title;
  switch (intent) {
    case "remaining":
      return remainingWork(p);

    case "waiting": {
      const items = waitingOn(user, p);
      return block(`${name} — waiting on you`, items.length ? items : ["Nothing needs your action right now."]);
    }

    case "total":
      return block(
        `${name} — total price`,
        [
          `Baseline contract: ${formatPKR(l.baseline)}`,
          `Approved changes: +${formatPKR(l.additions)}`,
          `Deductions: −${formatPKR(l.deductions)}`,
          `**Contract total: ${formatPKR(l.contractTotal)}**`,
        ],
        `Paid and confirmed ${formatPKR(l.paidConfirmed)}, so ${formatPKR(l.netPayable)} is still payable.`,
      );

    case "payable":
      return block(`${name} — still payable`, [
        `Contract total: ${formatPKR(l.contractTotal)}`,
        `Paid and confirmed: −${formatPKR(l.paidConfirmed)}`,
        `**Net payable: ${formatPKR(l.netPayable)}**`,
        ...(l.paidUnconfirmed ? [`${formatPKR(l.paidUnconfirmed)} sent but not yet confirmed by the contractor`] : []),
        ...(l.paidDisputed ? [`${formatPKR(l.paidDisputed)} disputed: contractor says not received`] : []),
      ]);

    case "payments":
      return block(
        `${name} — payments`,
        p.payments.length
          ? p.payments.map((pay) => `${formatPKR(pay.amount)} by ${pay.method} on ${formatDate(pay.paidOn)}: ${paymentState(pay)}`)
          : ["No payments recorded yet."],
        "Payments are sent and confirmed on the **Payments** tab. If money didn't arrive, the contractor taps **Not received?** there with a reason.",
      );

    case "changes":
      return block(
        `${name} — change orders`,
        p.changeOrders.length
          ? [...p.changeOrders]
              .sort((a, b) => a.number - b.number)
              .map((c) => `CO-${c.number} ${c.title}: ${changeStatusLabel(c)}, ${c.amount === null ? "not priced yet" : formatSignedPKR(c.amount)}`)
          : ["No change orders yet."],
        `Approved changes add +${formatPKR(l.additions)} to the bill.`,
      );

    case "milestones":
      return block(
        `${name} — milestones`,
        [...p.milestones].sort((a, b) => a.position - b.position).map((m) => `${m.position}. ${m.title}: ${MILESTONE_STATUS_LABEL[m.status]} (${formatPKR(m.amount)})`),
      );

    case "summary": {
      const done = p.milestones.filter((m) => m.status === "verified").length;
      return block(`${name} — summary`, [
        `Stage: ${projectStage(p)}`,
        `Milestones verified: ${done} of ${p.milestones.length}`,
        `Contract total: ${formatPKR(l.contractTotal)}`,
        `**Net payable: ${formatPKR(l.netPayable)}**`,
        `Open change orders: ${l.pendingChanges}`,
      ]);
    }

    default:
      return OFF_TOPIC;
  }
}
