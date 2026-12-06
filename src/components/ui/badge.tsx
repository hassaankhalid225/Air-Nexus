import type { ReactNode } from "react";

const TONES = {
  neutral: "bg-line/60 text-ink",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  blue: "bg-blueprint-soft text-blueprint",
  brick: "bg-brick-soft text-brick",
} as const;

export type Tone = keyof typeof TONES;

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>;
}
