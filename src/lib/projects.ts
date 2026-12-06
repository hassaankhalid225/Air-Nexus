import "server-only";
import { notFound } from "next/navigation";
import { asc, desc, eq, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { auditEvents, changeOrders, milestones, payments, projects, users } from "@/db/schema";
import type { SessionUser } from "@/lib/auth/session";
import { computeLedger } from "@/lib/domain";

const ownerUser = alias(users, "owner_user");
const contractorUser = alias(users, "contractor_user");

const projectSelect = {
  project: projects,
  ownerName: ownerUser.name,
  ownerPhone: ownerUser.phone,
  contractorName: contractorUser.name,
  contractorPhone: contractorUser.phone,
};

export async function listProjects(user: SessionUser) {
  const rows = await db
    .select(projectSelect)
    .from(projects)
    .innerJoin(ownerUser, eq(ownerUser.id, projects.ownerId))
    .innerJoin(contractorUser, eq(contractorUser.id, projects.contractorId))
    .where(or(eq(projects.ownerId, user.id), eq(projects.contractorId, user.id)))
    .orderBy(desc(projects.createdAt));
  return Promise.all(
    rows.map(async (r) => {
      const [ms, cos, pays] = await Promise.all([
        db.select().from(milestones).where(eq(milestones.projectId, r.project.id)),
        db.select().from(changeOrders).where(eq(changeOrders.projectId, r.project.id)),
        db.select().from(payments).where(eq(payments.projectId, r.project.id)),
      ]);
      return { ...r, milestones: ms, ledger: computeLedger(ms, cos, pays), changeOrders: cos, payments: pays };
    }),
  );
}

/** Loads a project only if the user is its owner or contractor — otherwise a 404 (no data leak). */
export async function getProjectForUser(projectId: string, user: SessionUser) {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) notFound();
  const [row] = await db
    .select(projectSelect)
    .from(projects)
    .innerJoin(ownerUser, eq(ownerUser.id, projects.ownerId))
    .innerJoin(contractorUser, eq(contractorUser.id, projects.contractorId))
    .where(eq(projects.id, projectId));
  if (!row || (row.project.ownerId !== user.id && row.project.contractorId !== user.id)) notFound();
  return row;
}

export async function getProjectData(projectId: string) {
  const [ms, cos, pays, events] = await Promise.all([
    db.select().from(milestones).where(eq(milestones.projectId, projectId)).orderBy(asc(milestones.position)),
    db.select().from(changeOrders).where(eq(changeOrders.projectId, projectId)).orderBy(desc(changeOrders.number)),
    db.select().from(payments).where(eq(payments.projectId, projectId)).orderBy(desc(payments.paidOn)),
    db.select().from(auditEvents).where(eq(auditEvents.projectId, projectId)).orderBy(desc(auditEvents.createdAt)),
  ]);
  return { milestones: ms, changeOrders: cos, payments: pays, events, ledger: computeLedger(ms, cos, pays) };
}

export async function listContractors() {
  return db.select({ id: users.id, name: users.name }).from(users).where(eq(users.role, "contractor")).orderBy(asc(users.name));
}
