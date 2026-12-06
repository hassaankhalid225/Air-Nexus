import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { auditEvents, changeOrders, milestones, payments, projects, users } from "@/db/schema";
import type { SessionUser } from "@/lib/auth/session";
import { computeLedger } from "@/lib/domain";
import { isUuid } from "@/lib/validation";

const ownerUser = alias(users, "owner_user");
const contractorUser = alias(users, "contractor_user");

const projectSelect = {
  project: projects,
  ownerName: ownerUser.name,
  ownerPhone: ownerUser.phone,
  contractorName: contractorUser.name,
  contractorPhone: contractorUser.phone,
  contractorEmail: contractorUser.email,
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

/** The project if the user is its owner or contractor, otherwise null (bad id, missing, or someone else's). */
// Not cached: server actions read this before a write (e.g. signing), and the re-render must see the new row.
export async function findProjectForUser(projectId: string, user: SessionUser) {
  if (!isUuid(projectId)) return null;
  const [row] = await db
    .select(projectSelect)
    .from(projects)
    .innerJoin(ownerUser, eq(ownerUser.id, projects.ownerId))
    .innerJoin(contractorUser, eq(contractorUser.id, projects.contractorId))
    .where(eq(projects.id, projectId));
  if (!row || (row.project.ownerId !== user.id && row.project.contractorId !== user.id)) return null;
  return row;
}

/** For pages: same as findProjectForUser, but a 404 when not found (no data leak). */
export async function getProjectForUser(projectId: string, user: SessionUser) {
  return (await findProjectForUser(projectId, user)) ?? notFound();
}

export const getProjectData = cache(async (projectId: string) => {
  const [ms, cos, pays, events] = await Promise.all([
    db.select().from(milestones).where(eq(milestones.projectId, projectId)).orderBy(asc(milestones.position)),
    db.select().from(changeOrders).where(eq(changeOrders.projectId, projectId)).orderBy(desc(changeOrders.number)),
    db.select().from(payments).where(eq(payments.projectId, projectId)).orderBy(desc(payments.paidOn)),
    db.select().from(auditEvents).where(eq(auditEvents.projectId, projectId)).orderBy(desc(auditEvents.createdAt)),
  ]);
  return { milestones: ms, changeOrders: cos, payments: pays, events, ledger: computeLedger(ms, cos, pays) };
});

/** Thekedars this owner created, plus any already working on the owner's projects. Never everyone's. */
export async function listContractorsForOwner(ownerId: string) {
  const onMyProjects = db.select({ id: projects.contractorId }).from(projects).where(eq(projects.ownerId, ownerId));
  return db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(and(eq(users.role, "contractor"), or(eq(users.createdById, ownerId), inArray(users.id, onMyProjects))))
    .orderBy(asc(users.name));
}
