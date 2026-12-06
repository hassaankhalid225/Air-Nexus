const TAGS = [
  {
    name: "Owner change",
    tone: "bg-blueprint-soft text-blueprint",
    rule: "You asked for it, you pay for it.",
    example: "Bigger window in the master bedroom",
    amount: "+Rs 22,000",
    amountTone: "text-brick",
  },
  {
    name: "Contractor error",
    tone: "bg-bad-soft text-bad",
    rule: "Fixed at Rs 0. The cost field is locked.",
    example: "Lintel poured 4 inches low, redone",
    amount: "Rs 0",
    amountTone: "text-ink",
  },
  {
    name: "Unforeseen site condition",
    tone: "bg-warn-soft text-warn",
    rule: "Nobody's fault. Priced openly and approved together.",
    example: "Soft soil found, footing deepened",
    amount: "+Rs 65,000",
    amountTone: "text-brick",
  },
] as const;

export function FaultTags() {
  return (
    <section id="fault" aria-labelledby="fault-heading" className="scroll-mt-20 border-b border-line bg-card">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16 lg:py-24">
        <div>
          <h2 id="fault-heading" className="font-display text-5xl leading-[0.95] text-ink sm:text-6xl">
            Every change says whose it is.
          </h2>
          <p className="mt-4 max-w-md leading-relaxed text-muted">
            Most site arguments are not about the amount. They are about who caused it. BudgetBrick makes
            that call when the change is raised, not three months later at settlement.
          </p>
        </div>
        <ul className="divide-y divide-line border-y border-line">
          {TAGS.map((tag) => (
            <li key={tag.name} className="grid gap-2 py-5 sm:grid-cols-[11rem_1fr_auto] sm:items-baseline sm:gap-6">
              <span className={`w-fit rounded-sm px-2 py-1 text-xs font-medium ${tag.tone}`}>{tag.name}</span>
              <div>
                <p className="font-medium text-ink">{tag.rule}</p>
                <p className="mt-1 text-sm text-muted">e.g. {tag.example}</p>
              </div>
              <span className={`font-mono tabular text-sm font-semibold ${tag.amountTone}`}>{tag.amount}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
