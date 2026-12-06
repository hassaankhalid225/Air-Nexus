import { pgTable, uuid, text, integer, timestamp, pgEnum, index, jsonb, type AnyPgColumn } from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["owner", "contractor"]);
export const milestoneStatusEnum = pgEnum("milestone_status", [
  "pending",
  "in_progress",
  "submitted",
  "revision",
  "verified",
]);
export const changeCategoryEnum = pgEnum("change_category", [
  "owner_change",
  "contractor_error",
  "site_condition",
]);
export const changeStatusEnum = pgEnum("change_status", ["requested", "quoted", "approved", "rejected"]);
// Progress of the actual building work on an approved change order.
export const changeWorkStatusEnum = pgEnum("change_work_status", ["not_started", "submitted", "revision", "verified"]);
export const paymentMethodEnum = pgEnum("payment_method", ["bank", "cash", "cheque"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  // Null for owners who sign in with Google (via Supabase Auth); they have no password here.
  passwordHash: text("password_hash"),
  role: roleEnum("role").notNull(),
  phone: text("phone"),
  // Contractor accounts are created by an owner, never by self sign-up.
  createdById: uuid("created_by_id").references((): AnyPgColumn => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  location: text("location").notNull(),
  plotSize: text("plot_size"),
  ownerId: uuid("owner_id").notNull().references(() => users.id),
  contractorId: uuid("contractor_id").notNull().references(() => users.id),
  ownerSignedAt: timestamp("owner_signed_at", { withTimezone: true }),
  contractorSignedAt: timestamp("contractor_signed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const milestones = pgTable(
  "milestones",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    title: text("title").notNull(),
    amount: integer("amount").notNull(),
    status: milestoneStatusEnum("status").notNull().default("pending"),
    proofPhoto: text("proof_photo"),
    proofNote: text("proof_note"),
    revisionNote: text("revision_note"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
  },
  (t) => [index("milestones_project_idx").on(t.projectId)],
);

export const changeOrders = pgTable(
  "change_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    category: changeCategoryEnum("category").notNull(),
    status: changeStatusEnum("status").notNull().default("requested"),
    // Signed PKR: positive = addition to the bill, negative = deduction.
    amount: integer("amount"),
    extraDays: integer("extra_days"),
    photo: text("photo"),
    requestedById: uuid("requested_by_id").notNull().references(() => users.id),
    quotedAt: timestamp("quoted_at", { withTimezone: true }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decisionNote: text("decision_note"),
    // After approval: the contractor proves the change was built, the owner verifies it.
    workStatus: changeWorkStatusEnum("work_status").notNull().default("not_started"),
    workPhotos: jsonb("work_photos").$type<string[]>(),
    workNote: text("work_note"),
    workRevisionNote: text("work_revision_note"),
    workSubmittedAt: timestamp("work_submitted_at", { withTimezone: true }),
    workVerifiedAt: timestamp("work_verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("change_orders_project_idx").on(t.projectId)],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    method: paymentMethodEnum("method").notNull(),
    reference: text("reference"),
    note: text("note"),
    paidOn: timestamp("paid_on", { withTimezone: true }).notNull().defaultNow(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    // Optional link to the verified work this payment is for (milestone or change order).
    milestoneId: uuid("milestone_id").references(() => milestones.id, { onDelete: "set null" }),
    changeOrderId: uuid("change_order_id").references(() => changeOrders.id, { onDelete: "set null" }),
    // Contractor says the money never arrived; it stays unpaid until resent+confirmed or withdrawn.
    disputedAt: timestamp("disputed_at", { withTimezone: true }),
    disputeNote: text("dispute_note"),
    // Owner withdrew the payment. Kept (never deleted) so the history stays complete.
    withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payments_project_idx").on(t.projectId)],
);

// Append-only: rows are only ever inserted, never updated or deleted by the app.
export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    actorName: text("actor_name").notNull(),
    actorRole: roleEnum("actor_role").notNull(),
    action: text("action").notNull(),
    detail: text("detail"),
    device: text("device"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_project_idx").on(t.projectId, t.createdAt)],
);

export type User = typeof users.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Milestone = typeof milestones.$inferSelect;
export type ChangeOrder = typeof changeOrders.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type AuditEvent = typeof auditEvents.$inferSelect;
