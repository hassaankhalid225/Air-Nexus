import Link from "next/link";
import { SignupForm } from "./signup-form";
import { GoogleSection } from "@/components/auth/google-section";

export const metadata = { title: "Create account — BudgetBrick" };

export default function SignupPage() {
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold">Create your owner account</h1>
      <p className="mt-1 text-sm text-muted">
        Already have one? <Link href="/login" className="font-medium text-blueprint underline-offset-4 hover:underline">Sign in</Link>
      </p>
      <GoogleSection label="Sign up with Google" />
      <SignupForm />
    </div>
  );
}
