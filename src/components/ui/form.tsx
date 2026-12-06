"use client";

import { useFormStatus } from "react-dom";
import { createContext, useContext, type ReactNode } from "react";

/** Pending flag for forms that submit from onSubmit (see useActionForm), where useFormStatus stays false. */
export const FormPendingContext = createContext(false);

export function SubmitButton({
  children,
  pendingText,
  variant = "primary",
  name,
  value,
  className = "",
}: {
  children: ReactNode;
  pendingText?: string;
  variant?: "primary" | "secondary" | "danger" | "ok";
  name?: string;
  value?: string;
  className?: string;
}) {
  const status = useFormStatus();
  const contextPending = useContext(FormPendingContext);
  const pending = status.pending || contextPending;
  const styles = {
    primary: "bg-ink text-paper hover:bg-ink/85",
    secondary: "bg-card text-ink border border-line hover:border-ink/40",
    danger: "bg-card text-bad border border-bad/40 hover:bg-bad-soft",
    ok: "bg-ok text-white hover:bg-ok/85",
  }[variant];
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={`inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-medium transition disabled:cursor-wait disabled:opacity-60 ${styles} ${className}`}
    >
      {pending ? (pendingText ?? "Saving…") : children}
    </button>
  );
}

export function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return <p className="mt-1 text-xs text-bad">{errors[0]}</p>;
}

export function FormMessage({ state }: { state: { ok: boolean; message?: string } | null }) {
  if (!state?.message) return null;
  return (
    <p
      role="status"
      className={`rounded-md px-3 py-2 text-sm ${state.ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}`}
    >
      {state.message}
    </p>
  );
}

export const inputClass =
  "mt-1 block w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-blueprint focus:outline-none focus:ring-2 focus:ring-blueprint/20";
export const labelClass = "block text-sm font-medium text-ink";
