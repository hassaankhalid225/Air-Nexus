"use client";

import { useActionState } from "react";
import { signup } from "../actions";
import { FieldError, FormMessage, SubmitButton, inputClass, labelClass } from "@/components/ui/form";

export function SignupForm() {
  const [state, action] = useActionState(signup, null);
  return (
    <form action={action} className="mt-6 space-y-4" noValidate>
      <FormMessage state={state} />
      <fieldset>
        <legend className={labelClass}>I am the</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {[
            { v: "owner", t: "Owner", d: "I'm building my house" },
            { v: "contractor", t: "Thekedar", d: "I build for clients" },
          ].map((r) => (
            <label key={r.v} className="cursor-pointer rounded-md border border-line bg-card p-3 text-sm has-[:checked]:border-ink has-[:checked]:ring-1 has-[:checked]:ring-ink">
              <input type="radio" name="role" value={r.v} defaultChecked={r.v === "owner"} className="sr-only" />
              <span className="block font-medium">{r.t}</span>
              <span className="block text-xs text-muted">{r.d}</span>
            </label>
          ))}
        </div>
        <FieldError errors={state?.fieldErrors?.role} />
      </fieldset>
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
