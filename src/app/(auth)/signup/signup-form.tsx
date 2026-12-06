"use client";

import { useActionState } from "react";
import { signup } from "../actions";
import { FieldError, FormMessage, SubmitButton, inputClass, labelClass } from "@/components/ui/form";

export function SignupForm() {
  const [state, action] = useActionState(signup, null);
  return (
    <form action={action} className="mt-6 space-y-4" noValidate>
      <FormMessage state={state} />
      <p className="rounded-md bg-blueprint-soft px-3 py-2 text-xs text-blueprint">
        Sign-up is for owners. You&apos;ll add your contractor and create their login when you start a project.
      </p>
      <div>
        <label htmlFor="name" className={labelClass}>Full name</label>
        <input id="name" name="name" autoComplete="name" className={inputClass} />
        <FieldError errors={state?.fieldErrors?.name} />
      </div>
      <div>
        <label htmlFor="email" className={labelClass}>Email</label>
        <input id="email" name="email" type="email" autoComplete="email" className={inputClass} />
        <FieldError errors={state?.fieldErrors?.email} />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" className={inputClass} />
        <FieldError errors={state?.fieldErrors?.password} />
      </div>
      <SubmitButton pendingText="Creating account…" className="w-full">Create account</SubmitButton>
    </form>
  );
}
