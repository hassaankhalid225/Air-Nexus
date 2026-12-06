"use client";

import { useRef } from "react";
import { useActionForm } from "@/components/ui/action-form";
import { login } from "../actions";
import { FieldError, FormMessage, FormPendingContext, SubmitButton, inputClass, labelClass } from "@/components/ui/form";

const DEMO = [
  { label: "Owner — Ayesha Raza", email: "owner@budgetbrick.demo" },
  { label: "Contractor — Rashid Builders", email: "thekedar@budgetbrick.demo" },
];

export function LoginForm() {
  const { state, isPending, formRef, onSubmit } = useActionForm(login);
  const emailRef = useRef<HTMLInputElement>(null);
  const passRef = useRef<HTMLInputElement>(null);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
      <FormPendingContext value={isPending}>
      <FormMessage state={state} />
      <div>
        <label htmlFor="email" className={labelClass}>Email</label>
        <input ref={emailRef} id="email" name="email" type="email" autoComplete="email" className={inputClass} />
        <FieldError errors={state?.fieldErrors?.email} />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>Password</label>
        <input ref={passRef} id="password" name="password" type="password" autoComplete="current-password" className={inputClass} />
        <FieldError errors={state?.fieldErrors?.password} />
      </div>
      <SubmitButton pendingText="Signing in…" className="w-full">Sign in</SubmitButton>
      <div className="rounded-md border border-dashed border-line p-3">
        <p className="font-mono text-[11px] uppercase tracking-widest text-muted">Demo accounts (sample data)</p>
        <div className="mt-2 grid gap-2">
          {DEMO.map((d) => (
            <button
              key={d.email}
              type="button"
              onClick={() => {
                if (emailRef.current) emailRef.current.value = d.email;
                if (passRef.current) passRef.current.value = "demo1234";
              }}
              className="rounded border border-line bg-card px-3 py-2 text-left text-sm hover:border-blueprint"
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>
      </FormPendingContext>
    </form>
  );
}
