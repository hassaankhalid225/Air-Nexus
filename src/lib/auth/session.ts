import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";

const COOKIE = "an_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return new TextEncoder().encode(secret);
}

export async function createSession(userId: string) {
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secretKey());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export type SessionUser = Omit<User, "passwordHash" | "createdById">;

/** Reads the user id from the signed cookie. Only a missing/forged/expired cookie means "signed out". */
async function readSessionUserId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const key = secretKey(); // misconfiguration must surface as an error, never as a silent logout
  try {
    const { payload } = await jwtVerify(token, key);
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

const DB_RETRY_DELAY_MS = 300;

async function loadUser(id: string) {
  const query = () =>
    db
      .select({ id: users.id, name: users.name, email: users.email, role: users.role, phone: users.phone, createdAt: users.createdAt })
      .from(users)
      .where(eq(users.id, id));
  try {
    return (await query())[0] ?? null;
  } catch (error) {
    // A cold or briefly busy database is not a reason to sign someone out: retry once, then let
    // the error page ("Try again") handle it instead of redirecting to /login.
    console.error("Session lookup failed, retrying once", error);
    await new Promise((r) => setTimeout(r, DB_RETRY_DELAY_MS));
    return (await query())[0] ?? null;
  }
}

/** Cached per request, so a layout + page + nested layout share one lookup. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const id = await readSessionUserId();
  if (!id) return null;
  return loadUser(id);
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
