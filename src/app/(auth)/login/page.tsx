import Link from "next/link";
import { LoginForm } from "./login-form";
import { GoogleSection } from "@/components/auth/google-section";

export const metadata = { title: "Sign in — BudgetBrick" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-muted">
        New here? <Link href="/signup" className="font-medium text-blueprint underline-offset-4 hover:underline">Create an owner account</Link>
      </p>
      <GoogleSection error={error} />
      <LoginForm />
      <p className="mt-4 text-xs text-muted">
        Contractor? You don&apos;t sign up — the owner creates your login and shares it with you.
      </p>
    </div>
  );
}
