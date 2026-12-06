const STEPS = [
  {
    title: "Agree the baseline",
    body: "Split the job into Foundation, Grey structure, Plaster and Finishing. Price each one, then both of you sign. That signed copy is the only number that counts.",
  },
  {
    title: "Lock every change",
    body: "The owner asks, the contractor quotes, the owner approves. Until both have said yes, the change stays locked and no one can bill for it.",
  },
  {
    title: "Prove and pay",
    body: "The contractor uploads site photos for each milestone. The owner verifies or asks for a revision with a reason within 48 hours, and every payment lands in the ledger.",
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-heading" className="scroll-mt-20 border-b border-line">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <h2 id="how-heading" className="max-w-xl font-display text-5xl leading-[0.95] text-ink sm:text-6xl">
          How it works
        </h2>
        <p className="mt-3 max-w-xl text-muted">Three steps, the same for every project, from the first column to the last coat of paint.</p>
        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-0">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative md:pr-10">
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-semibold text-brick">0{index + 1}</span>
                <span aria-hidden className="h-px flex-1 border-t border-dashed border-blueprint" />
              </div>
              <h3 className="mt-5 font-display text-3xl text-ink">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
