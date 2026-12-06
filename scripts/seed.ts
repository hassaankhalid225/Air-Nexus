import { config } from "dotenv";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import bcrypt from "bcryptjs";
import { inArray } from "drizzle-orm";
import * as s from "../src/db/schema";

config({ path: ".env.local" });

const DAY = 86_400_000;
// Fixed ids so links to the demo projects keep working after a reseed.
const RAZA_HOUSE_ID = "5eed0000-0000-4000-8000-000000000001";
const AHMED_SHOP_ID = "5eed0000-0000-4000-8000-000000000002";
const ago = (days: number, hours = 0) => new Date(Date.now() - days * DAY - hours * 3_600_000);

// A clearly-labelled sample site photo (SVG), so the demo never shows a broken image.
function samplePhoto(label: string, tone: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><rect width="640" height="420" fill="${tone}"/><g stroke="#00000022" stroke-width="2">${Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="${40 + i * 32}" x2="640" y2="${30 + i * 32}"/>`).join("")}</g><rect x="60" y="120" width="520" height="220" fill="#ffffff30" stroke="#00000040"/><text x="32" y="56" font-family="monospace" font-size="22" fill="#1d1b17">${label}</text><text x="32" y="392" font-family="monospace" font-size="16" fill="#1d1b17">SAMPLE SITE PHOTO · 33.5313° N, 73.1572° E</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = postgres(url, { max: 1, prepare: false });
  const db = drizzle(sql, { schema: s });

  // Demo users are upserted by email, never deleted: their ids stay the same, so a reseed
  // does not sign out anyone who is already logged in (judges, teammates, the demo laptop).
  const passwordHash = await bcrypt.hash("demo1234", 10);
  const upsertUser = async (values: typeof s.users.$inferInsert) => {
    const [row] = await db
      .insert(s.users)
      .values(values)
      .onConflictDoUpdate({
        target: s.users.email,
        set: { name: values.name, role: values.role, phone: values.phone, passwordHash: values.passwordHash, createdById: values.createdById ?? null },
      })
      .returning();
    return row;
  };
  const owner = await upsertUser({ name: "Ayesha Raza", email: "owner@budgetbrick.demo", passwordHash, role: "owner", phone: "0300 1234567" });
  const owner2 = await upsertUser({ name: "Bilal Ahmed", email: "bilal@budgetbrick.demo", passwordHash, role: "owner", phone: "0333 1112223" });
  // Thekedars never sign up themselves: the owner creates their login.
  const contractor = await upsertUser({ name: "Rashid Mehmood (Rashid Builders)", email: "thekedar@budgetbrick.demo", passwordHash, role: "contractor", phone: "0321 7654321", createdById: owner.id });

  // Reset ONLY the demo owners' projects. Projects created by real accounts are never touched,
  // so reseeding after a schema change can't wipe anyone's data. Milestones, change orders,
  // payments and audit events go with their project (ON DELETE CASCADE).
  await db.delete(s.projects).where(inArray(s.projects.ownerId, [owner.id, owner2.id]));

  const [house] = await db
    .insert(s.projects)
    .values({
      id: RAZA_HOUSE_ID,
      title: "Raza House",
      location: "Street 14, DHA Phase 2, Islamabad",
      plotSize: "10 marla",
      ownerId: owner.id,
      contractorId: contractor.id,
      ownerSignedAt: ago(62),
      contractorSignedAt: ago(61),
      createdAt: ago(64),
    })
    .returning();

  const houseMs = await db.insert(s.milestones).values([
    { projectId: house.id, position: 1, title: "Foundation & DPC", amount: 950_000, status: "verified", proofPhoto: samplePhoto("FOUNDATION · footing + DPC", "#cdbfa6"), proofNote: "Footings poured, DPC laid, curing done 7 days.", submittedAt: ago(40), verifiedAt: ago(39) },
    { projectId: house.id, position: 2, title: "Grey structure (walls + roof slab)", amount: 1_600_000, status: "verified", proofPhoto: samplePhoto("GREY STRUCTURE · roof slab", "#b9b3a8"), proofNote: "Roof slab poured, shuttering removed after 21 days.", submittedAt: ago(9), verifiedAt: ago(8) },
    { projectId: house.id, position: 3, title: "Plaster, electrical & plumbing", amount: 750_000, status: "submitted", proofPhoto: samplePhoto("PLASTER · ground floor", "#d9d2c4"), proofNote: "Ground floor plaster complete, conduits and water lines in walls.", submittedAt: ago(2, 6) },
    { projectId: house.id, position: 4, title: "Finishing (tiles, paint, woodwork)", amount: 900_000, status: "pending" },
  ]).returning();

  await db.insert(s.changeOrders).values([
    { projectId: house.id, number: 1, title: "Move kitchen wall 2 ft towards lounge", description: "Owner wants a bigger kitchen. Wall was already at plinth level — includes demolition of 1 course.", category: "owner_change", status: "approved", amount: 48_000, extraDays: 3, requestedById: owner.id, quotedAt: ago(35), decidedAt: ago(34), createdAt: ago(36), workStatus: "verified", workPhotos: [samplePhoto("CO-1 · kitchen wall moved 2 ft", "#d6c9b0"), samplePhoto("CO-1 · new wall plastered", "#cfc3ad")], workNote: "Wall rebuilt 2 ft towards lounge, plastered and cured.", workSubmittedAt: ago(20), workVerifiedAt: ago(19) },
    { projectId: house.id, number: 2, title: "Rock layer at north-east footing", description: "Hard rock found 4 ft down at NE corner. Needs breaker hire for 2 days.", category: "site_condition", status: "approved", amount: 35_000, extraDays: 2, requestedById: contractor.id, quotedAt: ago(45), decidedAt: ago(44), createdAt: ago(45), workStatus: "submitted", workPhotos: [samplePhoto("CO-2 · rock broken at NE footing", "#bdb6a9"), samplePhoto("CO-2 · footing poured", "#c8c1b3")], workNote: "Rock broken with hired breaker, footing poured to drawing depth.", workSubmittedAt: ago(0, 20) },
    { projectId: house.id, number: 3, title: "Stair landing window 6 inches off drawing", description: "Window opening built lower than drawing v2. Thekedar to rebuild lintel and opening.", category: "contractor_error", status: "approved", amount: 0, extraDays: 0, requestedById: owner.id, quotedAt: ago(7), decidedAt: ago(7), decisionNote: "Fix before plaster.", createdAt: ago(7) },
    { projectId: house.id, number: 4, title: "Drop tiles in servant quarter bathroom", description: "Owner will use cement floor there instead of tiles.", category: "owner_change", status: "quoted", amount: -22_000, extraDays: 0, requestedById: owner.id, quotedAt: ago(1), createdAt: ago(1, 5) },
    { projectId: house.id, number: 5, title: "Add steel grill on front balcony", description: "Simple square-bar grill, 12 ft long, painted black.", category: "owner_change", status: "requested", requestedById: owner.id, createdAt: ago(0, 3) },
  ]);

  await db.insert(s.payments).values([
    { projectId: house.id, amount: 1_000_000, method: "bank", reference: "IBFT 88213 · Meezan", note: "For: Foundation & DPC", paidOn: ago(60), confirmedAt: ago(60), milestoneId: houseMs[0].id },
    { projectId: house.id, amount: 1_500_000, method: "bank", reference: "IBFT 90442 · Meezan", note: "For: Grey structure", paidOn: ago(30), confirmedAt: ago(29), milestoneId: houseMs[1].id },
    { projectId: house.id, amount: 500_000, method: "cash", reference: "Voucher #12", note: "Paid on site for slab steel", paidOn: ago(1), confirmedAt: null },
  ]);

  const ev = (days: number, who: "owner" | "contractor", action: string, detail?: string) => ({
    projectId: house.id,
    actorName: who === "owner" ? owner.name : contractor.name,
    actorRole: who,
    action,
    detail,
    device: who === "owner" ? "Chrome · Android" : "Chrome · Windows",
    createdAt: ago(days),
  });
  await db.insert(s.auditEvents).values([
    ev(64, "owner", "Created project", "Raza House · 4 milestones · baseline Rs 4,200,000"),
    ev(62, "owner", "Signed baseline contract"),
    ev(61, "contractor", "Signed baseline contract", "Work unlocked"),
    ev(60, "owner", "Recorded payment", "Rs 1,000,000 · bank"),
    ev(60, "contractor", "Confirmed payment received", "Rs 1,000,000"),
    ev(45, "contractor", "Raised change CO-2", "Site condition · +Rs 35,000 · +2 days"),
    ev(44, "owner", "Approved change CO-2"),
    ev(40, "contractor", "Submitted proof", "Foundation & DPC"),
    ev(39, "owner", "Verified milestone", "Foundation & DPC"),
    ev(36, "owner", "Requested change CO-1", "Move kitchen wall 2 ft"),
    ev(35, "contractor", "Quoted change CO-1", "+Rs 48,000 · +3 days"),
    ev(34, "owner", "Approved change CO-1"),
    ev(30, "owner", "Recorded payment", "Rs 1,500,000 · bank"),
    ev(29, "contractor", "Confirmed payment received", "Rs 1,500,000"),
    ev(9, "contractor", "Submitted proof", "Grey structure"),
    ev(8, "owner", "Verified milestone", "Grey structure"),
    ev(7, "owner", "Flagged contractor error CO-3", "Stair window off drawing · fixed at Rs 0"),
    ev(7, "owner", "Approved change CO-3"),
    ev(2.25, "contractor", "Submitted proof", "Plaster, electrical & plumbing"),
    ev(1.2, "owner", "Requested change CO-4", "Drop servant quarter tiles"),
    ev(1, "contractor", "Quoted change CO-4", "−Rs 22,000 (deduction)"),
    ev(1, "owner", "Recorded payment", "Rs 500,000 · cash"),
    ev(0.12, "owner", "Requested change CO-5", "Front balcony grill"),
  ]);

  // A second, brand-new project so the "sign the baseline" step can be demoed live.
  const [shop] = await db
    .insert(s.projects)
    .values({ id: AHMED_SHOP_ID, title: "Ahmed Corner Shop", location: "Satellite Town, Sargodha", plotSize: "5 marla", ownerId: owner2.id, contractorId: contractor.id, ownerSignedAt: ago(0, 1) })
    .returning();
  await db.insert(s.milestones).values([
    { projectId: shop.id, position: 1, title: "Foundation", amount: 400_000 },
    { projectId: shop.id, position: 2, title: "Grey structure", amount: 750_000 },
    { projectId: shop.id, position: 3, title: "Shutter, plaster & paint", amount: 350_000 },
  ]);
  await db.insert(s.auditEvents).values([
    { projectId: shop.id, actorName: owner2.name, actorRole: "owner", action: "Created project", detail: "3 milestones · baseline Rs 1,500,000", createdAt: ago(0, 2) },
    { projectId: shop.id, actorName: owner2.name, actorRole: "owner", action: "Signed baseline contract", createdAt: ago(0, 1) },
  ]);

  await sql.end();
  console.log("seeded");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
