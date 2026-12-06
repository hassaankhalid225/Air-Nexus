"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, destroySession } from "@/lib/auth/session";
import { loginSchema, signupSchema, type FormState } from "@/lib/validation";

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };
  const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email));
  if (user && !user.passwordHash) {
    return { ok: false, message: "This account signs in with Google — use “Continue with Google”." };
  }
  if (!user?.passwordHash || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return { ok: false, message: "Email or password is wrong." };
  }
  await createSession(user.id);
  redirect("/projects");
}

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, parsed.data.email));
  if (existing) return { ok: false, fieldErrors: { email: ["An account with this email already exists — sign in instead."] } };
  const [user] = await db
    .insert(users)
    .values({
      name: parsed.data.name,
      email: parsed.data.email,
      role: "owner",
      passwordHash: await bcrypt.hash(parsed.data.password, 10),
    })
    .returning({ id: users.id });
  await createSession(user.id);
  redirect("/projects");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
