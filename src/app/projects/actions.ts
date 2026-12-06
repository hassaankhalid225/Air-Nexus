"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { and, eq, isNull, max } from "drizzle-orm";
import { db } from "@/db";
import { auditEvents, changeOrders, milestones, payments, projects, users } from "@/db/schema";
import { requireUser, type SessionUser } from "@/lib/auth/session";
import bcrypt from "bcryptjs";
import { getProjectForUser, listContractorsForOwner } from "@/lib/projects";
import { CATEGORY_LABEL, MAX_PHOTO_BYTES, isSigned } from "@/lib/domain";
import { formatPKR, formatSignedPKR } from "@/lib/format";
import { changeSchema, newContractorSchema, paymentSchema, projectSchema, quoteSchema, type FormState } from "@/lib/validation";

type Ctx = Awaited<ReturnType<typeof getProjectForUser>>;

const fail = (message: string): FormState => ({ ok: false, message });
const done = (message: string): FormState => ({ ok: true, message });

function firstError(err: { issues: { path: PropertyKey[]; message: string }[] }) {
  const issue = err.issues[0];
  if (!issue) return "Please check the form.";
  // Say which milestone row is wrong, e.g. "Milestone 3: At least Rs 1,000".
  if (issue.path[0] === "milestones" && typeof issue.path[1] === "number") return `Milestone ${issue.path[1] + 1}: ${issue.message}`;
  return issue.message;
}

/** Short device label for the audit trail ("Chrome · Android"). */
async function deviceLabel() {
  const ua = (await headers()).get("user-agent") ?? "";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Unknown";
  return `${browser} · ${os}`;
}

async function audit(projectId: string, user: SessionUser, action: string, detail?: string) {
  await db.insert(auditEvents).values({
    projectId,
    actorName: user.name,
    actorRole: user.role,
    action,
    detail,
    device: await deviceLabel(),
  });
}

async function load(formData: FormData) {
  const user = await requireUser();
  const ctx = await getProjectForUser(String(formData.get("projectId") ?? ""), user);
  return { user, ctx, isOwner: ctx.project.ownerId === user.id, isContractor: ctx.project.contractorId === user.id };
}

const refresh = (ctx: Ctx) => revalidatePath(`/projects/${ctx.project.id}`, "layout");

async function readPhoto(file: FormDataEntryValue | null): Promise<string | null | "too-big" | "bad-type"> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_PHOTO_BYTES) return "too-big";
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return "bad-type";
  const buf = Buffer.from(await file.arrayBuffer());
  return `data:${file.type};base64,${buf.toString("base64")}`;
}

// ---------- Projects ----------

export async function createProject(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "owner") return fail("Only the owner starts a project.");
  const titles = formData.getAll("mTitle").map(String);
  const amounts = formData.getAll("mAmount").map(String);
  const parsed = projectSchema.safeParse({
    title: formData.get("title"),
    location: formData.get("location"),
    plotSize: formData.get("plotSize") || undefined,
    milestones: titles
      .map((t, i) => ({ title: t, amount: amounts[i] }))
      .filter((m) => m.title.trim() || m.amount.trim()),
  });
  if (!parsed.success) return fail(firstError(parsed.error));

  // The owner either picks a contractor they already added, or creates the contractor's login right here.
  const mode = formData.get("contractorMode") === "new" ? "new" : "existing";
  let newContractor: { name: string; email: string; phone?: string; password: string } | null = null;
  let contractor: { id: string; name: string } | undefined;
  if (mode === "new") {
    const c = newContractorSchema.safeParse({
      contractorName: formData.get("contractorName"),
      contractorEmail: formData.get("contractorEmail"),
      contractorPhone: formData.get("contractorPhone") || undefined,
      contractorPassword: formData.get("contractorPassword"),
    });
    if (!c.success) return fail(firstError(c.error));
    const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.email, c.data.contractorEmail));
    if (taken) return fail("That email already has an account — choose the contractor from the list or use another email.");
    newContractor = { name: c.data.contractorName, email: c.data.contractorEmail, phone: c.data.contractorPhone, password: c.data.contractorPassword };
  } else {
    const allowed = await listContractorsForOwner(user.id);
    contractor = allowed.find((c) => c.id === String(formData.get("contractorId") ?? ""));
    if (!contractor) return fail("Choose a contractor, or add a new one.");
  }

  const projectId = await db.transaction(async (tx) => {
    if (newContractor) {
      const [created] = await tx
        .insert(users)
        .values({
          name: newContractor.name,
          email: newContractor.email,
          phone: newContractor.phone,
          role: "contractor",
          passwordHash: await bcrypt.hash(newContractor.password, 10),
          createdById: user.id,
        })
        .returning({ id: users.id, name: users.name });
      contractor = created;
    }
    if (!contractor) throw new Error("contractor missing after creation");
    const [p] = await tx
      .insert(projects)
      .values({ title: parsed.data.title, location: parsed.data.location, plotSize: parsed.data.plotSize, ownerId: user.id, contractorId: contractor.id })
      .returning({ id: projects.id });
    await tx.insert(milestones).values(parsed.data.milestones.map((m, i) => ({ projectId: p.id, position: i + 1, title: m.title, amount: m.amount })));
    return p.id;
  });
  const baseline = parsed.data.milestones.reduce((s, m) => s + m.amount, 0);
  if (newContractor) await audit(projectId, user, "Created contractor login", `${newContractor.name} · ${newContractor.email}`);
  await audit(projectId, user, "Created project", `${parsed.data.milestones.length} milestones · baseline ${formatPKR(baseline)}`);
  revalidatePath("/projects");
  redirect(`/projects/${projectId}`);
}

export async function signBaseline(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isOwner } = await load(formData);
  const field = isOwner ? "ownerSignedAt" : "contractorSignedAt";
  if (ctx.project[field]) return done("You have already signed.");
  await db.update(projects).set({ [field]: new Date() }).where(eq(projects.id, ctx.project.id));
  const bothSigned = isOwner ? Boolean(ctx.project.contractorSignedAt) : Boolean(ctx.project.ownerSignedAt);
  await audit(ctx.project.id, user, "Signed baseline contract", bothSigned ? "Both parties signed — work unlocked" : "Waiting for the other party");
  refresh(ctx);
  return done(bothSigned ? "Signed. Both parties agreed — work is unlocked." : "Signed. Waiting for the other party.");
}

// ---------- Milestones ----------

async function loadMilestone(formData: FormData) {
  const base = await load(formData);
  const [m] = await db
    .select()
    .from(milestones)
    .where(and(eq(milestones.id, String(formData.get("milestoneId") ?? "")), eq(milestones.projectId, base.ctx.project.id)));
  return { ...base, m };
}

export async function startMilestone(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isContractor, m } = await loadMilestone(formData);
  if (!m) return fail("Milestone not found.");
  if (!isContractor) return fail("Only the contractor starts work.");
  if (!isSigned(ctx.project)) return fail("Both parties must sign the baseline first.");
  if (m.status !== "pending") return done("Already started.");
  await db.update(milestones).set({ status: "in_progress" }).where(eq(milestones.id, m.id));
  await audit(ctx.project.id, user, "Started milestone", m.title);
  refresh(ctx);
  return done("Marked in progress.");
}

export async function submitProof(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isContractor, m } = await loadMilestone(formData);
  if (!m) return fail("Milestone not found.");
  if (!isContractor) return fail("Only the contractor submits proof.");
  if (m.status !== "in_progress" && m.status !== "revision") return fail("This milestone is not open for proof.");
  const photo = await readPhoto(formData.get("photo"));
  if (photo === "too-big") return fail("Photo is larger than 2 MB — please pick a smaller one.");
  if (photo === "bad-type") return fail("Use a JPG, PNG or WebP photo.");
  if (!photo) return fail("Attach a site photo as proof.");
  const note = String(formData.get("note") ?? "").trim().slice(0, 300);
  if (note.length < 5) return fail("Add a short note on what was done.");
  await db
    .update(milestones)
    .set({ status: "submitted", proofPhoto: photo, proofNote: note, submittedAt: new Date(), revisionNote: null })
    .where(eq(milestones.id, m.id));
  await audit(ctx.project.id, user, "Submitted proof", m.title);
  refresh(ctx);
  return done("Proof sent. The owner has 48 hours to check it.");
}

export async function reviewMilestone(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isOwner, m } = await loadMilestone(formData);
  if (!m) return fail("Milestone not found.");
  if (!isOwner) return fail("Only the owner verifies work.");
  if (m.status !== "submitted") return done("This milestone was already reviewed.");
  const decision = formData.get("decision");
  if (decision === "verify") {
    await db.update(milestones).set({ status: "verified", verifiedAt: new Date() }).where(eq(milestones.id, m.id));
    await audit(ctx.project.id, user, "Verified milestone", `${m.title} · ${formatPKR(m.amount)} now due`);
    refresh(ctx);
    return done("Verified — added to work done.");
  }
  const note = String(formData.get("note") ?? "").trim().slice(0, 300);
  if (note.length < 5) return fail("Tell the contractor what to fix (a reason is required).");
  await db.update(milestones).set({ status: "revision", revisionNote: note }).where(eq(milestones.id, m.id));
  await audit(ctx.project.id, user, "Requested revision", `${m.title}: ${note}`);
  refresh(ctx);
  return done("Revision requested.");
}

// ---------- Change orders ----------

export async function raiseChange(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isContractor } = await load(formData);
  if (!isSigned(ctx.project)) return fail("Sign the baseline first — changes are measured against it.");
  const parsed = changeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(firstError(parsed.error));
  const photo = await readPhoto(formData.get("photo"));
  if (photo === "too-big") return fail("Photo is larger than 2 MB.");
  if (photo === "bad-type") return fail("Use a JPG, PNG or WebP photo.");
  const { category } = parsed.data;
  const amount = parsed.data.amount === "" || parsed.data.amount === undefined ? null : parsed.data.amount;
  const days = parsed.data.extraDays === "" || parsed.data.extraDays === undefined ? null : parsed.data.extraDays;

  // Contractor errors are always free to the owner. A contractor who raises a change prices it at once.
  let status: "requested" | "quoted" = "requested";
  let finalAmount: number | null = null;
  let finalDays: number | null = null;
  if (category === "contractor_error") {
    status = "quoted";
    finalAmount = 0;
    finalDays = days ?? 0;
  } else if (isContractor) {
    if (amount === null || days === null) return fail("As the contractor, include the price and extra days.");
    status = "quoted";
    finalAmount = amount;
    finalDays = days;
  }

  const [{ n }] = await db.select({ n: max(changeOrders.number) }).from(changeOrders).where(eq(changeOrders.projectId, ctx.project.id));
  const number = (n ?? 0) + 1;
  await db.insert(changeOrders).values({
    projectId: ctx.project.id,
    number,
    title: parsed.data.title,
    description: parsed.data.description,
    category,
    status,
    amount: finalAmount,
    extraDays: finalDays,
    photo,
    requestedById: user.id,
    quotedAt: status === "quoted" ? new Date() : null,
  });
  await audit(
    ctx.project.id,
    user,
    `Raised change CO-${number}`,
    `${CATEGORY_LABEL[category]} · ${parsed.data.title}${finalAmount !== null ? ` · ${formatSignedPKR(finalAmount)}` : ""}`,
  );
  refresh(ctx);
  return done(status === "quoted" ? `CO-${number} raised. Waiting for the owner's approval.` : `CO-${number} raised. Waiting for the contractor's quote.`);
}

async function loadChange(formData: FormData) {
  const base = await load(formData);
  const [c] = await db
    .select()
    .from(changeOrders)
    .where(and(eq(changeOrders.id, String(formData.get("changeId") ?? "")), eq(changeOrders.projectId, base.ctx.project.id)));
  return { ...base, c };
}

export async function quoteChange(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isContractor, c } = await loadChange(formData);
  if (!c) return fail("Change order not found.");
  if (!isContractor) return fail("Only the contractor quotes a change.");
  if (c.status !== "requested") return done("This change was already quoted.");
  const parsed = quoteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(firstError(parsed.error));
  await db
    .update(changeOrders)
    .set({ status: "quoted", amount: parsed.data.amount, extraDays: parsed.data.extraDays, quotedAt: new Date() })
    .where(eq(changeOrders.id, c.id));
  await audit(ctx.project.id, user, `Quoted change CO-${c.number}`, `${formatSignedPKR(parsed.data.amount)} · +${parsed.data.extraDays} days`);
  refresh(ctx);
  return done("Quote sent to the owner.");
}

export async function decideChange(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isOwner, c } = await loadChange(formData);
  if (!c) return fail("Change order not found.");
  if (!isOwner) return fail("Only the owner approves a change.");
  if (c.status !== "quoted") return done("This change is not waiting for a decision.");
  const decision = formData.get("decision");
  const note = String(formData.get("note") ?? "").trim().slice(0, 300) || null;
  if (decision === "reject" && !note) return fail("Give a reason for rejecting.");
  const status = decision === "approve" ? "approved" : "rejected";
  await db.update(changeOrders).set({ status, decidedAt: new Date(), decisionNote: note }).where(eq(changeOrders.id, c.id));
  await audit(
    ctx.project.id,
    user,
    `${status === "approved" ? "Approved" : "Rejected"} change CO-${c.number}`,
    status === "approved" ? `${formatSignedPKR(c.amount ?? 0)} added to the bill` : `Reason: ${note}`,
  );
  refresh(ctx);
  return done(status === "approved" ? "Approved — work on this change is unlocked." : "Rejected — the original drawing stands.");
}

// ---------- Payments ----------

export async function recordPayment(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isOwner } = await load(formData);
  if (!isOwner) return fail("Only the owner records a payment.");
  const parsed = paymentSchema.safeParse({
    amount: formData.get("amount"),
    method: formData.get("method"),
    reference: formData.get("reference") || undefined,
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) return fail(firstError(parsed.error));
  await db.insert(payments).values({ projectId: ctx.project.id, ...parsed.data });
  await audit(ctx.project.id, user, "Recorded payment", `${formatPKR(parsed.data.amount)} · ${parsed.data.method}${parsed.data.reference ? ` · ${parsed.data.reference}` : ""}`);
  refresh(ctx);
  return done("Payment recorded. It counts once the contractor confirms receipt.");
}

export async function confirmPayment(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isContractor } = await load(formData);
  if (!isContractor) return fail("Only the contractor confirms receipt.");
  const [p] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.id, String(formData.get("paymentId") ?? "")), eq(payments.projectId, ctx.project.id)));
  if (!p) return fail("Payment not found.");
  if (p.confirmedAt) return done("Already confirmed.");
  if (p.withdrawnAt) return fail("The owner withdrew this payment.");
  await db.update(payments).set({ confirmedAt: new Date() }).where(eq(payments.id, p.id));
  await audit(ctx.project.id, user, "Confirmed payment received", formatPKR(p.amount));
  refresh(ctx);
  return done("Receipt confirmed.");
}

// ---------- Change-order work: proof → owner check ----------

const MAX_WORK_PHOTOS = 3;

export async function submitChangeWork(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isContractor, c } = await loadChange(formData);
  if (!c) return fail("Change order not found.");
  if (!isContractor) return fail("Only the contractor submits proof of the change.");
  if (c.status !== "approved") return fail("Work can only be proved after the owner approves the change.");
  if (c.workStatus !== "not_started" && c.workStatus !== "revision") return done("Proof was already sent.");
  const files = formData.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return fail("Add at least one photo of the finished change.");
  if (files.length > MAX_WORK_PHOTOS) return fail(`Up to ${MAX_WORK_PHOTOS} photos per change.`);
  const photos: string[] = [];
  for (const f of files) {
    const p = await readPhoto(f);
    if (p === "too-big") return fail("One photo is larger than 2 MB.");
    if (p === "bad-type") return fail("Use JPG, PNG or WebP photos.");
    if (p) photos.push(p);
  }
  const note = String(formData.get("note") ?? "").trim().slice(0, 300);
  if (note.length < 5) return fail("Add a short note on what was done.");
  await db
    .update(changeOrders)
    .set({ workStatus: "submitted", workPhotos: photos, workNote: note, workSubmittedAt: new Date(), workRevisionNote: null })
    .where(eq(changeOrders.id, c.id));
  await audit(ctx.project.id, user, `Submitted work for CO-${c.number}`, `${photos.length} photo(s) · ${note}`);
  refresh(ctx);
  return done("Sent to the owner to check.");
}

export async function reviewChangeWork(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isOwner, c } = await loadChange(formData);
  if (!c) return fail("Change order not found.");
  if (!isOwner) return fail("Only the owner checks the work.");
  if (c.workStatus !== "submitted") return done("This work was already reviewed.");
  if (formData.get("decision") === "verify") {
    await db.update(changeOrders).set({ workStatus: "verified", workVerifiedAt: new Date() }).where(eq(changeOrders.id, c.id));
    await audit(ctx.project.id, user, `Verified work on CO-${c.number}`, c.amount ? `${formatSignedPKR(c.amount)} now due` : "No cost");
    refresh(ctx);
    return done("Verified — the work matches what was agreed.");
  }
  const note = String(formData.get("note") ?? "").trim().slice(0, 300);
  if (note.length < 5) return fail("Tell the contractor what to fix (a reason is required).");
  await db.update(changeOrders).set({ workStatus: "revision", workRevisionNote: note }).where(eq(changeOrders.id, c.id));
  await audit(ctx.project.id, user, `Rejected work on CO-${c.number}`, note);
  refresh(ctx);
  return done("Sent back to the contractor with your reason.");
}

// ---------- Pay for verified work ----------

/** Owner pays for one verified milestone or change order; the contractor still confirms receipt. */
export async function payForItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isOwner } = await load(formData);
  if (!isOwner) return fail("Only the owner sends payments.");
  const kind = formData.get("kind") === "change" ? "change" : "milestone";
  const itemId = String(formData.get("itemId") ?? "");
  const parsed = paymentSchema.safeParse({
    amount: formData.get("amount"),
    method: formData.get("method"),
    reference: formData.get("reference") || undefined,
  });
  if (!parsed.success) return fail(firstError(parsed.error));

  let label: string;
  if (kind === "milestone") {
    const [m] = await db.select().from(milestones).where(and(eq(milestones.id, itemId), eq(milestones.projectId, ctx.project.id)));
    if (!m) return fail("Milestone not found.");
    if (m.status !== "verified") return fail("Verify the work before paying for it.");
    const [paid] = await db.select({ id: payments.id }).from(payments).where(and(eq(payments.milestoneId, m.id), isNull(payments.withdrawnAt)));
    if (paid) return done("A payment for this milestone is already recorded.");
    label = m.title;
  } else {
    const [c] = await db.select().from(changeOrders).where(and(eq(changeOrders.id, itemId), eq(changeOrders.projectId, ctx.project.id)));
    if (!c) return fail("Change order not found.");
    if (c.workStatus !== "verified") return fail("Verify the work before paying for it.");
    if ((c.amount ?? 0) <= 0) return fail("Nothing to pay for this change.");
    const [paid] = await db.select({ id: payments.id }).from(payments).where(and(eq(payments.changeOrderId, c.id), isNull(payments.withdrawnAt)));
    if (paid) return done("A payment for this change is already recorded.");
    label = `CO-${c.number} ${c.title}`;
  }

  await db.insert(payments).values({
    projectId: ctx.project.id,
    ...parsed.data,
    note: `For: ${label}`,
    milestoneId: kind === "milestone" ? itemId : null,
    changeOrderId: kind === "change" ? itemId : null,
  });
  await audit(ctx.project.id, user, "Sent payment", `${formatPKR(parsed.data.amount)} · ${parsed.data.method} · for ${label}`);
  refresh(ctx);
  return done("Payment sent. It counts once the contractor confirms receipt.");
}

// ---------- Payment disputes: "I never got this money" ----------

async function loadPayment(formData: FormData) {
  const base = await load(formData);
  const [p] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.id, String(formData.get("paymentId") ?? "")), eq(payments.projectId, base.ctx.project.id)));
  return { ...base, p };
}

export async function disputePayment(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isContractor, p } = await loadPayment(formData);
  if (!p) return fail("Payment not found.");
  if (!isContractor) return fail("Only the contractor can say a payment didn't arrive.");
  if (p.confirmedAt) return fail("You already confirmed this payment.");
  if (p.withdrawnAt) return done("The owner already withdrew this payment.");
  if (p.disputedAt) return done("Already marked as not received.");
  const note = String(formData.get("reason") ?? "").trim().slice(0, 300);
  if (note.length < 5) return fail("Say what's wrong, e.g. \"No transfer in my account, reference doesn't match\".");
  await db.update(payments).set({ disputedAt: new Date(), disputeNote: note }).where(eq(payments.id, p.id));
  await audit(ctx.project.id, user, "Disputed payment — not received", `${formatPKR(p.amount)} · ${note}`);
  refresh(ctx);
  return done("Marked as not received. The owner has been asked to check it.");
}

export async function resolveDispute(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, ctx, isOwner, p } = await loadPayment(formData);
  if (!p) return fail("Payment not found.");
  if (!isOwner) return fail("Only the owner resolves a payment dispute.");
  if (!p.disputedAt || p.confirmedAt || p.withdrawnAt) return done("This payment is not in dispute.");

  if (formData.get("decision") === "withdraw") {
    await db.update(payments).set({ withdrawnAt: new Date() }).where(eq(payments.id, p.id));
    await audit(ctx.project.id, user, "Withdrew disputed payment", `${formatPKR(p.amount)} · never counted as paid`);
    refresh(ctx);
    return done("Payment withdrawn. You can send a new one any time.");
  }

  const proof = String(formData.get("proof") ?? "").trim().slice(0, 80);
  if (proof.length < 3) return fail("Add the proof — a new transfer reference or receipt number.");
  await db
    .update(payments)
    .set({ disputedAt: null, reference: proof, note: [p.note, `Resent after dispute ("${p.disputeNote}")`].filter(Boolean).join(" · ") })
    .where(eq(payments.id, p.id));
  await audit(ctx.project.id, user, "Resent payment with proof", `${formatPKR(p.amount)} · ${proof}`);
  refresh(ctx);
  return done("Sent back to the contractor to confirm.");
}
