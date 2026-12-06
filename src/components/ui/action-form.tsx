"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/lib/validation";
import { FormMessage, FormPendingContext } from "./form";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

/**
 * Runs a server action from onSubmit instead of <form action>. React 19 resets a form after an
 * action passed to `action`, which wiped typed text and picked photos when the server said no.
 * Here the fields are kept on an error and cleared only on success.
 */
export function useActionForm(action: Action, confirm?: string) {
  const [state, formAction, isPending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isPending) return;
    if (confirm && !window.confirm(confirm)) return;
    // Pass the clicked button so its name/value (e.g. decision=verify) is sent, as a normal submit would.
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const fd = new FormData(e.currentTarget, submitter);
    startTransition(() => formAction(fd));
  };

  return { state, isPending, formRef, onSubmit };
}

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
  const { state, isPending, formRef, onSubmit } = useActionForm(action, confirm);
  return (
    <form ref={formRef} onSubmit={onSubmit} className={className} aria-busy={isPending}>
      <FormPendingContext value={isPending}>
        {Object.entries(hidden).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        {children}
        <div className="mt-2 empty:hidden">
          <FormMessage state={state} />
        </div>
      </FormPendingContext>
    </form>
  );
}
