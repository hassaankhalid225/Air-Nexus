import { isGoogleSignInEnabled } from "@/lib/supabase/config";
import { GoogleButton } from "./google-button";

const ERRORS: Record<string, string> = {
  google: "Google sign-in didn't finish. Please try again, or use email and password.",
  contractor: "That Google email belongs to a contractor account. Contractors sign in with the email and password their owner gave them.",
};

/** Google sign-in block for owners, with the divider. Renders nothing if Supabase isn't configured. */
export function GoogleSection({ error, label }: { error?: string; label?: string }) {
  const message = error ? ERRORS[error] : undefined;
  if (!isGoogleSignInEnabled) return null;
  return (
    <div className="mt-6 space-y-4">
      {message && <p role="alert" className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">{message}</p>}
      <GoogleButton label={label} />
      <p className="text-center text-[11px] text-muted">Google sign-in is for owners</p>
      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  );
}
