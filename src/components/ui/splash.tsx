import { BRAND_NAME } from "./logo";

// Bottom row first, so the mark is laid like a real wall: course by course.
const BRICKS = [
  { x: 6.5, y: 20.5 },
  { x: 13.5, y: 20.5 },
  { x: 20.5, y: 20.5 },
  { x: 13.5, y: 14.5 },
  { x: 20.5, y: 14.5 },
  { x: 20.5, y: 8.5 },
];

/**
 * Opening splash: the logo tile pops in, its bricks drop into place, the name rises,
 * then the whole sheet lifts away. Pure CSS (see .splash in globals.css), shown once
 * per browser session and never for reduced-motion users.
 */
export function Splash() {
  return (
    <div aria-hidden className="splash">
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 32 32" className="splash-mark size-28 sm:size-36">
          <rect x="1" y="1" width="30" height="30" rx="6" className="fill-brick" />
          {BRICKS.map((b, i) => (
            <rect
              key={`${b.x}-${b.y}`}
              x={b.x}
              y={b.y}
              width="5"
              height="5"
              rx="1"
              className="splash-brick fill-paper"
              style={{ animationDelay: `${0.45 + i * 0.1}s` }}
            />
          ))}
        </svg>
        <p className="mt-6 flex overflow-hidden font-display text-5xl leading-none text-ink sm:text-6xl">
          {BRAND_NAME.split("").map((letter, i) => (
            <span key={i} className="splash-letter" style={{ animationDelay: `${1.05 + i * 0.035}s` }}>
              {letter}
            </span>
          ))}
        </p>
        <span className="splash-rule mt-4 h-px w-40 bg-brick" />
        <p className="splash-tag mt-4 font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
          Every change, agreed in writing
        </p>
      </div>
    </div>
  );
}
