"use client";

import { useActionState, useId, useState } from "react";
import { Plus, X } from "lucide-react";
import { createProject } from "@/app/projects/actions";
import { FormMessage, SubmitButton, inputClass, labelClass } from "@/components/ui/form";
import { formatPKR } from "@/lib/format";

type Row = { key: number; title: string; amount: string };

const DEFAULT_ROWS = ["Foundation & DPC", "Grey structure", "Plaster, electrical & plumbing", "Finishing"];
const MAX_ROWS = 12;

export function NewProjectForm({ contractors }: { contractors: { id: string; name: string }[] }) {
  const [state, formAction] = useActionState(createProject, null);
  const [rows, setRows] = useState<Row[]>(() => DEFAULT_ROWS.map((title, i) => ({ key: i, title, amount: "" })));
  const [nextKey, setNextKey] = useState(DEFAULT_ROWS.length);
  const uid = useId();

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

  return (
    <form action={formAction} className="mt-6 space-y-6">
      <section className="rounded-lg border border-line bg-card p-5">
        <h2 className="text-sm font-semibold">Site & parties</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor={`${uid}-title`} className={labelClass}>Project name</label>
            <input id={`${uid}-title`} name="title" required minLength={3} maxLength={80} placeholder="House 14, Street 7" className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${uid}-location`} className={labelClass}>Site address</label>
            <input id={`${uid}-location`} name="location" required minLength={5} maxLength={160} placeholder="G-13/2, Islamabad" className={inputClass} />
          </div>
          <div>
            <label htmlFor={`${uid}-plot`} className={labelClass}>
              Plot size <span className="font-normal text-muted">(optional)</span>
            </label>
            <input id={`${uid}-plot`} name="plotSize" maxLength={30} placeholder="10 marla" className={inputClass} />
          </div>
          <div>
            <label htmlFor={`${uid}-contractor`} className={labelClass}>Thekedar</label>
            <select id={`${uid}-contractor`} name="contractorId" required defaultValue="" className={inputClass}>
              <option value="" disabled>
                {contractors.length ? "Choose a thekedar" : "No thekedar accounts yet"}
              </option>
              {contractors.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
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
                <input
                  id={`${uid}-mt-${r.key}`}
                  name="mTitle"
                  value={r.title}
                  onChange={(e) => update(r.key, { title: e.target.value })}
                  maxLength={80}
                  placeholder="Stage name"
                  className={inputClass}
                />
              </div>
              <div className="col-start-2 sm:col-start-auto">
                <label htmlFor={`${uid}-ma-${r.key}`} className="sr-only">Milestone {i + 1} amount in rupees</label>
                <input
                  id={`${uid}-ma-${r.key}`}
                  name="mAmount"
                  type="number"
                  inputMode="numeric"
                  min={1000}
                  step={1}
                  value={r.amount}
                  onChange={(e) => update(r.key, { amount: e.target.value })}
                  placeholder="Amount (Rs)"
                  className={`${inputClass} font-mono tabular`}
                />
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
          <SubmitButton pendingText="Creating…">Create project & send for signing</SubmitButton>
          <p className="text-xs text-muted">Nothing is final until both of you sign.</p>
        </div>
      </div>
    </form>
  );
}
