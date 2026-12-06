"use client";

import { useActionState, useId, useState, startTransition, type FormEvent } from "react";
import { Plus, X, UserPlus, Users } from "lucide-react";
import { createProject } from "@/app/projects/actions";
import { FormMessage, inputClass, labelClass } from "@/components/ui/form";
import { formatPKR } from "@/lib/format";

type Row = { key: number; title: string; amount: string };
type Contractor = { id: string; name: string; email: string };

const DEFAULT_ROWS = ["Foundation & DPC", "Grey structure", "Plaster, electrical & plumbing", "Finishing"];
const MAX_ROWS = 12;

export function NewProjectForm({ contractors }: { contractors: Contractor[] }) {
  const [state, formAction, isPending] = useActionState(createProject, null);
  const [rows, setRows] = useState<Row[]>(() => DEFAULT_ROWS.map((title, i) => ({ key: i, title, amount: "" })));
  const [nextKey, setNextKey] = useState(DEFAULT_ROWS.length);
  const [mode, setMode] = useState<"existing" | "new">(contractors.length ? "existing" : "new");
  // Controlled fields so a validation error never wipes what the owner typed.
  const [fields, setFields] = useState({
    title: "",
    location: "",
    plotSize: "",
    contractorId: "",
    contractorName: "",
    contractorEmail: "",
    contractorPhone: "",
    contractorPassword: "",
  });
  const uid = useId();
  const set = (k: keyof typeof fields) => (e: { target: { value: string } }) => setFields((f) => ({ ...f, [k]: e.target.value }));

  const baseline = rows.reduce((s, r) => {
    const n = Number(r.amount);
    return s + (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
  }, 0);

  const update = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const addRow = () => {
    setRows((rs) => [...rs, { key: nextKey, title: "", amount: "" }]);
    setNextKey((k) => k + 1);
  };
  const removeRow = (key: number) => setRows((rs) => rs.filter((r) => r.key !== key));

  // Submit manually (not via the form `action` prop) so React does not reset the form on an error.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  };

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-6" noValidate>
      <section className="rounded-lg border border-line bg-card p-5">
        <h2 className="text-sm font-semibold">Site</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor={`${uid}-title`} className={labelClass}>Project name</label>
            <input id={`${uid}-title`} name="title" value={fields.title} onChange={set("title")} maxLength={80} placeholder="House 14, Street 7" className={inputClass} />
          </div>
          <div>
            <label htmlFor={`${uid}-location`} className={labelClass}>Site address</label>
            <input id={`${uid}-location`} name="location" value={fields.location} onChange={set("location")} maxLength={160} placeholder="G-13/2, Islamabad" className={inputClass} />
          </div>
          <div>
            <label htmlFor={`${uid}-plot`} className={labelClass}>
              Plot size <span className="font-normal text-muted">(optional)</span>
            </label>
            <input id={`${uid}-plot`} name="plotSize" value={fields.plotSize} onChange={set("plotSize")} maxLength={30} placeholder="10 marla" className={inputClass} />
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold">Contractor</h2>
          <p className="text-xs text-muted">Contractors can&apos;t sign up — you create their login and share it with them.</p>
        </div>
        <input type="hidden" name="contractorMode" value={mode} />
        <div className="mt-3 inline-flex rounded-md border border-line p-1 text-sm" role="tablist" aria-label="Contractor">
          <button type="button" role="tab" aria-selected={mode === "existing"} disabled={!contractors.length} onClick={() => setMode("existing")}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40 ${mode === "existing" ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}
            title={contractors.length ? undefined : "You haven't added any contractor yet"}>
            <Users className="size-4" /> My contractors
          </button>
          <button type="button" role="tab" aria-selected={mode === "new"} onClick={() => setMode("new")}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 ${mode === "new" ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}>
            <UserPlus className="size-4" /> Add new contractor
          </button>
        </div>

        {mode === "existing" ? (
          <div className="mt-4 max-w-md">
            <label htmlFor={`${uid}-contractor`} className={labelClass}>Choose contractor</label>
            <select id={`${uid}-contractor`} name="contractorId" value={fields.contractorId} onChange={set("contractorId")} className={inputClass}>
              <option value="" disabled>Choose a contractor</option>
              {contractors.map((c) => (
                <option key={c.id} value={c.id}>{c.name} — {c.email}</option>
              ))}
            </select>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${uid}-cname`} className={labelClass}>Contractor / company name</label>
              <input id={`${uid}-cname`} name="contractorName" value={fields.contractorName} onChange={set("contractorName")} maxLength={80} placeholder="Ustad Akram (Akram Builders)" className={inputClass} />
            </div>
            <div>
              <label htmlFor={`${uid}-cphone`} className={labelClass}>Phone <span className="font-normal text-muted">(optional)</span></label>
              <input id={`${uid}-cphone`} name="contractorPhone" value={fields.contractorPhone} onChange={set("contractorPhone")} maxLength={20} placeholder="0300 1234567" className={inputClass} />
            </div>
            <div>
              <label htmlFor={`${uid}-cemail`} className={labelClass}>Login email</label>
              <input id={`${uid}-cemail`} name="contractorEmail" type="email" autoComplete="off" value={fields.contractorEmail} onChange={set("contractorEmail")} placeholder="akram@example.com" className={inputClass} />
            </div>
            <div>
              <label htmlFor={`${uid}-cpass`} className={labelClass}>Password for the contractor</label>
              <input id={`${uid}-cpass`} name="contractorPassword" type="text" autoComplete="new-password" value={fields.contractorPassword} onChange={set("contractorPassword")} placeholder="At least 8 characters" className={`${inputClass} font-mono`} />
            </div>
            <p className="text-xs text-muted sm:col-span-2">
              Share this email and password with your contractor (WhatsApp or in person). They sign in at the same login page and only see projects you add them to.
            </p>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-line bg-card p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold">Payment milestones</h2>
          <p className="text-xs text-muted">{rows.length} of {MAX_ROWS}</p>
        </div>
        <ol className="mt-4 space-y-3">
          {rows.map((r, i) => (
            <li key={r.key} className="grid grid-cols-[1.5rem_1fr_auto] items-end gap-2 sm:grid-cols-[1.5rem_1fr_11rem_auto]">
              <span className="pb-2.5 font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <label htmlFor={`${uid}-mt-${r.key}`} className="sr-only">Milestone {i + 1} title</label>
                <input id={`${uid}-mt-${r.key}`} name="mTitle" value={r.title} onChange={(e) => update(r.key, { title: e.target.value })} maxLength={80} placeholder="Stage name" className={inputClass} />
              </div>
              <div className="col-start-2 sm:col-start-auto">
                <label htmlFor={`${uid}-ma-${r.key}`} className="sr-only">Milestone {i + 1} amount in rupees</label>
                <input id={`${uid}-ma-${r.key}`} name="mAmount" type="number" inputMode="numeric" min={1000} step={1} value={r.amount} onChange={(e) => update(r.key, { amount: e.target.value })} placeholder="Amount (Rs)" className={`${inputClass} font-mono tabular`} />
              </div>
              <button
                type="button"
                onClick={() => removeRow(r.key)}
                disabled={rows.length <= 1}
                title={rows.length <= 1 ? "A contract needs at least one milestone" : "Remove this milestone"}
                aria-label={`Remove milestone ${i + 1}`}
                className="row-start-1 col-start-3 mb-0.5 inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-bad-soft hover:text-bad disabled:cursor-not-allowed disabled:opacity-40 sm:row-start-auto sm:col-start-auto"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={addRow}
          disabled={rows.length >= MAX_ROWS}
          className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-md border border-dashed border-line px-3 text-sm text-muted hover:border-ink/40 hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="size-4" /> Add milestone
        </button>

        <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
          <p className="text-sm text-muted">Baseline</p>
          <p className="font-mono tabular text-xl font-semibold text-brick" aria-live="polite">{formatPKR(baseline)}</p>
        </div>
      </section>

      <div className="space-y-3">
        <FormMessage state={state} />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-10 items-center justify-center rounded-md bg-ink px-4 text-sm font-medium text-paper transition hover:bg-ink/85 disabled:cursor-wait disabled:opacity-60"
          >
            {isPending ? "Creating…" : "Create project & send for signing"}
          </button>
          <p className="text-xs text-muted">Nothing is final until both of you sign.</p>
        </div>
      </div>
    </form>
  );
}
