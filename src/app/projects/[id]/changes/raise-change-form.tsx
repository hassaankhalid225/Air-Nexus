"use client";

import { useState } from "react";
import { raiseChange } from "../../actions";
import { ActionForm } from "@/components/ui/action-form";
import { SubmitButton, inputClass } from "@/components/ui/form";
import { PhotoInput } from "@/components/ui/photo-input";
import { CATEGORY_HINT, CATEGORY_LABEL } from "@/lib/domain";

type Category = keyof typeof CATEGORY_LABEL;

export function RaiseChangeForm({ projectId, isOwner }: { projectId: string; isOwner: boolean }) {
  const [category, setCategory] = useState<Category>("owner_change");
  const needsPrice = !isOwner && category !== "contractor_error";
  return (
    <ActionForm action={raiseChange} hidden={{ projectId }} className="grid gap-3 rounded-lg border border-line bg-card p-4">
      <p className="font-medium">Raise a change</p>
      <div>
        <label htmlFor="co-title" className="block text-sm font-medium">What changes?</label>
        <input id="co-title" name="title" required minLength={4} maxLength={100} placeholder="e.g. Move kitchen wall 2 ft" className={inputClass} />
      </div>
      <div>
        <label htmlFor="co-desc" className="block text-sm font-medium">Details</label>
        <textarea id="co-desc" name="description" required minLength={10} maxLength={1000} rows={3} placeholder="Where on site, what's already built, what has to be redone" className={inputClass} />
      </div>
      <fieldset>
        <legend className="text-sm font-medium">Who caused it?</legend>
        <div className="mt-1 grid gap-1.5">
          {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
            <label key={c} className="flex cursor-pointer gap-2 rounded-md border border-line p-2 text-sm has-[:checked]:border-ink">
              <input type="radio" name="category" value={c} checked={category === c} onChange={() => setCategory(c)} className="mt-0.5" />
              <span>
                <span className="font-medium">{CATEGORY_LABEL[c]}</span>
                <span className="block text-xs text-muted">{CATEGORY_HINT[c]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {needsPrice && (
        <div className="grid grid-cols-[1fr_90px] gap-2">
          <div>
            <label htmlFor="co-amount" className="block text-sm font-medium">Price (Rs)</label>
            <input id="co-amount" name="amount" type="number" step="1" required placeholder="35000" className={inputClass} />
          </div>
          <div>
            <label htmlFor="co-days" className="block text-sm font-medium">Days</label>
            <input id="co-days" name="extraDays" type="number" min="0" max="365" required defaultValue={0} className={inputClass} />
          </div>
        </div>
      )}
      {isOwner && category !== "contractor_error" && <p className="text-xs text-muted">The contractor will price this. Nothing is built until you approve the price.</p>}
      {category === "contractor_error" && <p className="text-xs text-bad">Logged at Rs 0 — the contractor fixes it at their own cost.</p>}
      <PhotoInput label="Photo or marked-up drawing (optional)" />
      <SubmitButton pendingText="Raising…">Raise change order</SubmitButton>
    </ActionForm>
  );
}
