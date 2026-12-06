import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isGoogleSignInEnabled } from "@/lib/supabase/config";

/**
 * Google → Supabase redirects here with a one-time code. We exchange it server-side, read the
 * verified Google email, then find or create the OWNER in Neon and issue our own session cookie.
 * Contractor accounts can never be created here — only an owner can create those.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${reason}`, url.origin));

  const code = url.searchParams.get("code");
  if (!isGoogleSignInEnabled || !code) return fail("google");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  const email = data.user?.email?.trim().toLowerCase();
  if (error || !email) {
    console.error("Google sign-in failed", error?.message);
    return fail("google");
  }
  // We only needed the verified identity; the app session is ours, not Supabase's.
  await supabase.auth.signOut();

  const [existing] = await db.select({ id: users.id, role: users.role }).from(users).where(eq(users.email, email));
  if (existing && existing.role !== "owner") return fail("contractor");

  let userId = existing?.id;
  if (!userId) {
    const meta = data.user?.user_metadata ?? {};
    const name = String(meta.full_name ?? meta.name ?? email.split("@")[0]).slice(0, 80);
    const [created] = await db.insert(users).values({ name, email, role: "owner", passwordHash: null }).returning({ id: users.id });
    userId = created.id;
  }
  await createSession(userId);
  return NextResponse.redirect(new URL("/projects", url.origin));
}
