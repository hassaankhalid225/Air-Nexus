import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in — Air-Nexus" };

export default function LoginPage() {
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-muted">
        New here? <Link href="/signup" className="font-medium text-blueprint underline-offset-4 hover:underline">Create an account</Link>
      </p>
      <LoginForm />
      <p className="mt-4 text-xs text-muted">
        Thekedar? You don&apos;t sign up — the owner creates your login and shares it with you.
      </p>
    </div>
  );
}
