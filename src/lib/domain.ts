import type { ChangeOrder, Milestone, Payment } from "@/db/schema";

/** Owner has this many hours to verify or reject submitted proof before it is flagged. */
export const REVIEW_SLA_HOURS = 48;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
/** All photos in one upload together; keeps the request under the server-action body limit (next.config.ts). */
export const MAX_UPLOAD_TOTAL_BYTES = 3 * 1024 * 1024;

export const CATEGORY_LABEL = {
  owner_change: "Owner change",
  contractor_error: "Contractor error",
  site_condition: "Site condition",
} as const;

export const CATEGORY_HINT = {
  owner_change: "Owner asked for it — added to the owner's bill.",
  contractor_error: "Built off the drawing — contractor fixes it at Rs 0.",
  site_condition: "Rock, water, hidden pipes — priced and agreed like any change.",
} as const;

export const MILESTONE_STATUS_LABEL = {
  pending: "Not started",
  in_progress: "In progress",
  submitted: "Awaiting owner check",
  revision: "Revision requested",
  verified: "Verified",
} as const;

export const CHANGE_STATUS_LABEL = {
  requested: "Waiting for quote",
  quoted: "Waiting for owner",
  approved: "Approved — work unlocked",
  rejected: "Rejected — drawing stands",
} as const;

/** Status wording for a change; an owner-flagged contractor error waits on the contractor, not on a quote. */
export function changeStatusLabel(c: { status: keyof typeof CHANGE_STATUS_LABEL; category: string }) {
  return c.status === "requested" && c.category === "contractor_error"
    ? "Waiting for contractor to accept or contest"
    : CHANGE_STATUS_LABEL[c.status];
}

export type Ledger = {
  baseline: number;
  additions: number;
  deductions: number;
  contractTotal: number;
  verifiedWork: number;
  paidConfirmed: number;
  paidUnconfirmed: number;
  paidDisputed: number;
  netPayable: number;
  pendingChanges: number;
};

/** Net payable = (Baseline + Approved additions − Deductions) − Total paid (confirmed by contractor). */
export function computeLedger(ms: Milestone[], cos: ChangeOrder[], pays: Payment[]): Ledger {
  const baseline = ms.reduce((s, m) => s + m.amount, 0);
  const approved = cos.filter((c) => c.status === "approved");
  const additions = approved.reduce((s, c) => s + Math.max(c.amount ?? 0, 0), 0);
  const deductions = approved.reduce((s, c) => s + Math.max(-(c.amount ?? 0), 0), 0);
  const contractTotal = baseline + additions - deductions;
  // A change only counts as work done once the owner has verified it was built.
  const verifiedWork =
    ms.filter((m) => m.status === "verified").reduce((s, m) => s + m.amount, 0) +
    approved.filter((c) => c.workStatus === "verified").reduce((s, c) => s + (c.amount ?? 0), 0);
  const paidConfirmed = pays.filter((p) => p.confirmedAt).reduce((s, p) => s + p.amount, 0);
  // Only confirmed money is "paid". Pending excludes disputed and withdrawn payments.
  const live = pays.filter((p) => !p.withdrawnAt && !p.confirmedAt);
  const paidUnconfirmed = live.filter((p) => !p.disputedAt).reduce((s, p) => s + p.amount, 0);
  const paidDisputed = live.filter((p) => p.disputedAt).reduce((s, p) => s + p.amount, 0);
  const pendingChanges = cos.filter((c) => c.status === "requested" || c.status === "quoted").length;
  return {
    baseline,
    additions,
    deductions,
    contractTotal,
    verifiedWork,
    paidConfirmed,
    paidUnconfirmed,
    paidDisputed,
    netPayable: contractTotal - paidConfirmed,
    pendingChanges,
  };
}

/** Contract total minus every payment not withdrawn (confirmed, awaiting receipt or disputed): the most the owner may still send. */
export const contractRemaining = (l: Ledger) => l.contractTotal - l.paidConfirmed - l.paidUnconfirmed - l.paidDisputed;

/** A payment the contractor still has to confirm or dispute (not confirmed, withdrawn or disputed). */
export const isAwaitingReceipt = (p: Payment) => !p.confirmedAt && !p.withdrawnAt && !p.disputedAt;
/** A disputed payment the owner still has to resend with proof or withdraw. */
export const isOpenDispute = (p: Payment) => Boolean(p.disputedAt) && !p.confirmedAt && !p.withdrawnAt;

/** Counts of items waiting on this party's action, per project tab. */
export function waitingCounts(role: "owner" | "contractor", ms: Milestone[], cos: ChangeOrder[], pays: Payment[]) {
  if (role === "owner") {
    return {
      milestones: ms.filter((m) => m.status === "submitted").length,
      changes: cos.filter((c) => c.status === "quoted" || (c.status === "approved" && c.workStatus === "submitted")).length,
      payments: pays.filter(isOpenDispute).length,
    };
  }
  return {
    milestones: ms.filter((m) => m.status === "revision").length,
    changes: cos.filter((c) => c.status === "requested" || (c.status === "approved" && c.workStatus === "revision")).length,
    payments: pays.filter(isAwaitingReceipt).length,
  };
}

export const isSigned = (p: { ownerSignedAt: Date | null; contractorSignedAt: Date | null }) =>
  Boolean(p.ownerSignedAt && p.contractorSignedAt);
