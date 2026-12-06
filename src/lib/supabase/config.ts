/** Supabase is used only as the Google sign-in provider for owners; all app data lives in Neon. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const isGoogleSignInEnabled = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
