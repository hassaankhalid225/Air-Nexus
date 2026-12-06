"use client";

import { useActionState, type ReactNode } from "react";
import type { FormState } from "@/lib/validation";
import { FormMessage } from "./form";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

/** Wraps a server action form: hidden ids, pending state and an inline result message. */
export function ActionForm({
  action,
  hidden,
  children,
  className = "",
  confirm,
}: {
  action: Action;
  hidden: Record<string, string>;
  children: ReactNode;
  className?: string;
  confirm?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {children}
      <div className="mt-2 empty:hidden">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
