"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { and, eq, isNull, max } from "drizzle-orm";
import { db } from "@/db";
import { auditEvents, changeOrders, milestones, payments, projects, users } from "@/db/schema";
import { requireUser, type SessionUser } from "@/lib/auth/session";
import bcrypt from "bcryptjs";
import { findProjectForUser, getProjectData, listContractorsForOwner } from "@/lib/projects";
import { CATEGORY_LABEL, MAX_PHOTO_BYTES, MAX_UPLOAD_TOTAL_BYTES, contractRemaining, isSigned } from "@/lib/domain";
import { formatPKR, formatSignedPKR } from "@/lib/format";
import { changeSchema, isUuid, newContractorSchema, paymentSchema, projectSchema, quoteSchema, type FormState } from "@/lib/validation";

type Ctx = NonNullable<Awaited<ReturnType<typeof findProjectForUser>>>;

const fail = (message: string): FormState => ({ ok: false, message });
const done = (message: string): FormState => ({ ok: true, message });
const PROJECT_GONE = fail("This project could not be found. Reload the page and try again.");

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

/** Returns null (instead of a 404 page) when the project id is bad or not this user's, so forms can show a message. */
async function load(formData: FormData) {
  const user = await requireUser();
  const ctx = await findProjectForUser(String(formData.get("projectId") ?? ""), user);
  if (!ctx) return null;
  return { user, ctx, isOwner: ctx.project.ownerId === user.id, isContractor: ctx.project.contractorId === user.id };
}

/** Reads a uuid field from the form; malformed ids become null so Postgres never sees them. */
const idField = (formData: FormData, key: string) => {
  const v = String(formData.get(key) ?? "");
  return isUuid(v) ? v : null;
};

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
  const loaded = await load(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isOwner } = loaded;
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
  if (!base) return null;
  const id = idField(formData, "milestoneId");
  const [m] = id ? await db.select().from(milestones).where(and(eq(milestones.id, id), eq(milestones.projectId, base.ctx.project.id))) : [];
  return { ...base, m };
}

export async function startMilestone(_prev: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadMilestone(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isContractor, m } = loaded;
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
  const loaded = await loadMilestone(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isContractor, m } = loaded;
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
  const loaded = await loadMilestone(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isOwner, m } = loaded;
  if (!m) return fail("Milestone not found.");
  if (!isOwner) return fail("Only the owner verifies work.");
  if (m.status !== "submitted") return done("This milestone was already reviewed.");
  const decision = formData.get("decision");
  if (decision !== "verify" && decision !== "revision") return fail("Choose Verify or Request revision.");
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
  const loaded = await load(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isContractor } = loaded;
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
  // When the OWNER flags a contractor error it goes to the contractor first, to accept (fix at Rs 0) or contest.
  let status: "requested" | "quoted" = "requested";
  let finalAmount: number | null = null;
  let finalDays: number | null = null;
  if (category === "contractor_error") {
    status = isContractor ? "quoted" : "requested";
    finalAmount = 0;
    finalDays = isContractor ? (days ?? 0) : null;
  } else if (isContractor) {
    if (amount === null || days === null) return fail("As the contractor, include the price and extra days.");
    if (category === "site_condition" && amount <= 0) return fail("A site condition adds cost — enter a price above Rs 0.");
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
  if (status === "quoted") return done(`CO-${number} raised. Waiting for the owner's approval.`);
  return done(
    category === "contractor_error"
      ? `CO-${number} sent to the contractor to accept the fix at Rs 0 or contest it.`
      : `CO-${number} raised. Waiting for the contractor's quote.`,
  );
}

async function loadChange(formData: FormData) {
  const base = await load(formData);
  if (!base) return null;
  const id = idField(formData, "changeId");
  const [c] = id ? await db.select().from(changeOrders).where(and(eq(changeOrders.id, id), eq(changeOrders.projectId, base.ctx.project.id))) : [];
  return { ...base, c };
}

export async function quoteChange(_prev: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadChange(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isContractor, c } = loaded;
  if (!c) return fail("Change order not found.");
  if (!isContractor) return fail("Only the contractor quotes a change.");
  if (c.status !== "requested") return done("This change was already quoted.");
  if (c.category === "contractor_error") return fail("This is flagged as your error — accept the fix or contest it instead of quoting.");
  const parsed = quoteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(firstError(parsed.error));
  if (c.category === "site_condition" && parsed.data.amount <= 0) return fail("A site condition adds cost — enter a price above Rs 0.");
  await db
    .update(changeOrders)
    .set({ status: "quoted", amount: parsed.data.amount, extraDays: parsed.data.extraDays, quotedAt: new Date() })
    .where(eq(changeOrders.id, c.id));
  await audit(ctx.project.id, user, `Quoted change CO-${c.number}`, `${formatSignedPKR(parsed.data.amount)} · +${parsed.data.extraDays} days`);
  refresh(ctx);
  return done("Quote sent to the owner.");
}

export async function decideChange(_prev: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadChange(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isOwner, c } = loaded;
  if (!c) return fail("Change order not found.");
  if (!isOwner) return fail("Only the owner approves a change.");
  if (c.status !== "quoted") return done("This change is not waiting for a decision.");
  const decision = formData.get("decision");
  if (decision !== "approve" && decision !== "reject") return fail("Choose Approve or Reject.");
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
  const loaded = await load(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isOwner } = loaded;
  if (!isOwner) return fail("Only the owner records a payment.");
  if (!isSigned(ctx.project)) return fail("Both parties must sign the baseline before any payment.");
  const parsed = paymentSchema.safeParse({
    amount: formData.get("amount"),
    method: formData.get("method"),
    reference: formData.get("reference") || undefined,
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) return fail(firstError(parsed.error));
  const { ledger } = await getProjectData(ctx.project.id);
  const stillOwed = contractRemaining(ledger);
  if (stillOwed <= 0) return fail("Nothing is left to pay on this contract (counting payments already sent).");
  if (parsed.data.amount > stillOwed) return fail(`That is more than the ${formatPKR(stillOwed)} still owed on the contract (counting payments already sent).`);
  await db.insert(payments).values({ projectId: ctx.project.id, ...parsed.data });
  await audit(ctx.project.id, user, "Recorded payment", `${formatPKR(parsed.data.amount)} · ${parsed.data.method}${parsed.data.reference ? ` · ${parsed.data.reference}` : ""}`);
  refresh(ctx);
  return done("Payment recorded. It counts once the contractor confirms receipt.");
}

export async function confirmPayment(_prev: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadPayment(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isContractor, p } = loaded;
  if (!isContractor) return fail("Only the contractor confirms receipt.");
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
  const loaded = await loadChange(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isContractor, c } = loaded;
  if (!c) return fail("Change order not found.");
  if (!isContractor) return fail("Only the contractor submits proof of the change.");
  if (c.status !== "approved") return fail("Work can only be proved after the owner approves the change.");
  if (c.workStatus !== "not_started" && c.workStatus !== "revision") return done("Proof was already sent.");
  const files = formData.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return fail("Add at least one photo of the finished change.");
  if (files.length > MAX_WORK_PHOTOS) return fail(`Up to ${MAX_WORK_PHOTOS} photos per change.`);
  if (files.reduce((sum, f) => sum + f.size, 0) > MAX_UPLOAD_TOTAL_BYTES) return fail("Photos together are larger than 3 MB — send fewer or smaller photos.");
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
  const loaded = await loadChange(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isOwner, c } = loaded;
  if (!c) return fail("Change order not found.");
  if (!isOwner) return fail("Only the owner checks the work.");
  if (c.workStatus !== "submitted") return done("This work was already reviewed.");
  const decision = formData.get("decision");
  if (decision !== "verify" && decision !== "revision") return fail("Choose Verify or Reject.");
  if (decision === "verify") {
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
  const loaded = await load(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isOwner } = loaded;
  if (!isOwner) return fail("Only the owner sends payments.");
  if (!isSigned(ctx.project)) return fail("Both parties must sign the baseline before any payment.");
  const kind = formData.get("kind") === "change" ? "change" : "milestone";
  const itemId = idField(formData, "itemId");
  if (!itemId) return fail("That item could not be found. Reload the page and try again.");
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
    if (parsed.data.amount !== m.amount) return fail(`Pay the full ${formatPKR(m.amount)} for this milestone. Use the Payments tab for other amounts.`);
    label = m.title;
  } else {
    const [c] = await db.select().from(changeOrders).where(and(eq(changeOrders.id, itemId), eq(changeOrders.projectId, ctx.project.id)));
    if (!c) return fail("Change order not found.");
    if (c.workStatus !== "verified") return fail("Verify the work before paying for it.");
    if ((c.amount ?? 0) <= 0) return fail("Nothing to pay for this change.");
    const [paid] = await db.select({ id: payments.id }).from(payments).where(and(eq(payments.changeOrderId, c.id), isNull(payments.withdrawnAt)));
    if (paid) return done("A payment for this change is already recorded.");
    if (parsed.data.amount !== c.amount) return fail(`Pay the full ${formatPKR(c.amount ?? 0)} for this change. Use the Payments tab for other amounts.`);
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
  if (!base) return null;
  const id = idField(formData, "paymentId");
  const [p] = id ? await db.select().from(payments).where(and(eq(payments.id, id), eq(payments.projectId, base.ctx.project.id))) : [];
  return { ...base, p };
}

export async function disputePayment(_prev: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadPayment(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isContractor, p } = loaded;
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
  const loaded = await loadPayment(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isOwner, p } = loaded;
  if (!p) return fail("Payment not found.");
  if (!isOwner) return fail("Only the owner resolves a payment dispute.");
  if (!p.disputedAt || p.confirmedAt || p.withdrawnAt) return done("This payment is not in dispute.");

  const decision = formData.get("decision");
  if (decision !== "withdraw" && decision !== "resend") return fail("Choose Resend or Withdraw.");
  if (decision === "withdraw") {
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

// ---------- Owner flags a contractor error: the contractor accepts the fix or contests it ----------

const CONTEST_CATEGORIES = ["owner_change", "site_condition"] as const;
const NOT_WAITING = done("This change is not waiting for your response.");
/** Matches the row only while it is still an open owner-flagged fault, so accept and contest can't both win. */
const openFault = (id: string) =>
  and(eq(changeOrders.id, id), eq(changeOrders.status, "requested"), eq(changeOrders.category, "contractor_error"));

export async function respondToFault(_prev: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadChange(formData);
  if (!loaded) return PROJECT_GONE;
  const { user, ctx, isContractor, c } = loaded;
  if (!c) return fail("Change order not found.");
  if (!isContractor) return fail("Only the contractor responds to a fault the owner raised.");
  if (c.category !== "contractor_error" || c.status !== "requested") return NOT_WAITING;

  if (formData.get("decision") === "accept") {
    const days = Number(String(formData.get("extraDays") ?? "0").trim() || "0");
    if (!Number.isInteger(days) || days < 0 || days > 365) return fail("Days to fix must be a whole number from 0 to 365.");
    const now = new Date();
    const updated = await db
      .update(changeOrders)
      .set({ status: "approved", amount: 0, extraDays: days, quotedAt: now, decidedAt: now, decisionNote: null })
      .where(openFault(c.id))
      .returning({ id: changeOrders.id });
    if (!updated.length) return NOT_WAITING; // the other answer (contest) landed first
    await audit(ctx.project.id, user, `Accepted fault on CO-${c.number}`, `Will fix at Rs 0${days ? ` · ${days} days` : ""}`);
    refresh(ctx);
    return done("Accepted. Fix it on site, then upload photos of the corrected work for the owner to verify.");
  }

  const category = CONTEST_CATEGORIES.find((k) => k === formData.get("category"));
  if (!category) return fail("Choose what it really is: an owner change or a site condition.");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300);
  if (reason.length < 10) return fail("Explain why this isn't your error (10+ characters).");
  const parsed = quoteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(firstError(parsed.error));
  if (parsed.data.amount <= 0) return fail("A contested change needs a price above Rs 0.");
  const updated = await db
    .update(changeOrders)
    .set({
      status: "quoted",
      category,
      amount: parsed.data.amount,
      extraDays: parsed.data.extraDays,
      quotedAt: new Date(),
      description: `${c.description}

Contractor contests the fault: ${reason}`.slice(0, 2000),
    })
    .where(openFault(c.id))
    .returning({ id: changeOrders.id });
  if (!updated.length) return NOT_WAITING; // the other answer (accept) landed first
  await audit(
    ctx.project.id,
    user,
    `Contested fault on CO-${c.number}`,
    `Says it is ${CATEGORY_LABEL[category].toLowerCase()} · ${formatSignedPKR(parsed.data.amount)} · ${reason}`,
  );
  refresh(ctx);
  return done("Sent to the owner with your reason and price. They approve or reject it.");
}
