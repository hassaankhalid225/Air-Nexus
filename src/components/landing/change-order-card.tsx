import { Check } from "lucide-react";

function Sign({ who, when }: { who: string; when: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid h-5 w-5 place-items-center rounded-full bg-ok-soft text-ok">
        <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
      </span>
      <span className="text-sm text-ink">{who}</span>
      <span className="ml-auto font-mono text-xs text-muted">{when}</span>
    </div>
  );
}

export function ChangeOrderCard() {
  return (
    <article aria-label="Sample change order CO-3" className="relative rounded-md border border-line bg-card p-5 shadow-[0_1px_0_var(--line),0_12px_32px_-18px_rgba(0,0,0,0.25)] sm:p-6">
      <div className="flex items-start justify-between gap-3 border-b border-dashed border-line pb-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-blueprint">Change order · CO-3</p>
          <h3 className="mt-1 text-lg font-semibold leading-snug text-ink">Move kitchen wall 2 ft towards the lounge</h3>
        </div>
        <span className="shrink-0 rounded-sm bg-blueprint-soft px-2 py-1 text-xs font-medium text-blueprint">Owner change</span>
      </div>

      <dl className="grid grid-cols-2 gap-4 py-4">
        <div>
          <dt className="text-xs text-muted">Cost</dt>
          <dd className="font-mono tabular text-xl font-semibold text-brick">+Rs 48,000</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Time</dt>
          <dd className="font-mono tabular text-xl font-semibold text-ink">+3 days</dd>
        </div>
      </dl>

      <div className="space-y-2 border-t border-dashed border-line pt-4">
        <Sign who="Quoted by contractor" when="12 Nov, 10:42" />
        <Sign who="Approved by owner" when="12 Nov, 19:05" />
      </div>

      <p className="mt-4 rounded-sm bg-ok-soft px-3 py-2 text-xs font-medium text-ok">
        Both locks open. Work on this change can start.
      </p>
    </article>
  );
}
