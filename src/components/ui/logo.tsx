export const BRAND_NAME = "BudgetBrick";

// Bricks stacked into rising bars: the build and its budget, tracked together.
const BRICKS = [
  { x: 6.5, y: 20.5 },
  { x: 13.5, y: 20.5 },
  { x: 13.5, y: 14.5 },
  { x: 20.5, y: 20.5 },
  { x: 20.5, y: 14.5 },
  { x: 20.5, y: 8.5 },
];

export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={`shrink-0 ${className}`}>
      <rect x="1" y="1" width="30" height="30" rx="6" className="fill-brick" />
      {BRICKS.map((b) => (
        <rect key={`${b.x}-${b.y}`} x={b.x} y={b.y} width="5" height="5" rx="1" className="fill-paper" />
      ))}
    </svg>
  );
}

export function Logo({ markClassName }: { markClassName?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-base font-semibold tracking-tight text-ink">
      <LogoMark className={markClassName} />
      {BRAND_NAME}
    </span>
  );
}
