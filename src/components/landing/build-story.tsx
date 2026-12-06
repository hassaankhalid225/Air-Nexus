"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Camera, Hand, Lock } from "lucide-react";
import { formatRs } from "./format";
import type { HouseScene } from "./house-scene";

const STAGE_COUNT = 4;

// Sample milestones; they add up to the Rs 42,00,000 baseline in the ledger section.
const MILESTONES = [
  {
    name: "Foundation",
    scope: "Footings, plinth beam and damp-proof course",
    amount: 950_000,
    status: "Verified · paid in full",
    tone: "bg-ok-soft text-ok",
    proof: "6 site photos, verified by the owner on 18 Sep",
  },
  {
    name: "Grey structure",
    scope: "Columns, brick walls and both roof slabs",
    amount: 1_840_000,
    status: "Verified · Rs 9,00,000 paid",
    tone: "bg-ok-soft text-ok",
    proof: "11 site photos, verified on 30 Oct",
  },
  {
    name: "Plaster",
    scope: "Inside and outside plaster, the street face left in brick",
    amount: 620_000,
    status: "Photos in review · owner has 48 h",
    tone: "bg-warn-soft text-warn",
    proof: "Includes CO-3: kitchen wall moved, +Rs 48,000, owner change",
  },
  {
    name: "Finishing",
    scope: "Windows, tiles, paint, boundary wall and gate",
    amount: 790_000,
    status: "Locked until plaster is verified",
    tone: "bg-blueprint-soft text-blueprint",
    proof: "Unlocks for billing only after the owner signs off on plaster",
  },
] as const;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function BuildStory() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<HouseScene | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  // Load three.js only on the client, after first paint.
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    let disposed = false;
    let cleanup = () => {};

    import("./house-scene")
      .then(({ HouseScene }) => {
        if (disposed) return;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const scene = new HouseScene(canvas, { reducedMotion });
        sceneRef.current = scene;
        const html = document.documentElement;
        scene.setDark(html.classList.contains("dark"));
        scene.setProgress(readProgress(section));

        const themeObserver = new MutationObserver(() => scene.setDark(html.classList.contains("dark")));
        themeObserver.observe(html, { attributes: true, attributeFilter: ["class"] });
        const visibility = new IntersectionObserver(([entry]) => scene.setActive(entry.isIntersecting));
        visibility.observe(section);
        const onResize = () => scene.resize();
        window.addEventListener("resize", onResize);

        cleanup = () => {
          themeObserver.disconnect();
          visibility.disconnect();
          window.removeEventListener("resize", onResize);
          scene.dispose();
          sceneRef.current = null;
        };
        setStatus("ready");
      })
      .catch((error: unknown) => {
        console.error("3D hero could not start", error);
        if (!disposed) setStatus("failed");
      });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  // Scroll position inside the tall section drives the build.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let queued = 0;
    const update = () => {
      queued = 0;
      const p = readProgress(section);
      sceneRef.current?.setProgress(p);
      setProgress(p);
    };
    const onScroll = () => {
      if (!queued) queued = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(queued);
    };
  }, []);

  function scrollToProgress(p: number, smooth: boolean) {
    const section = sectionRef.current;
    if (!section) return;
    const travel = section.offsetHeight - window.innerHeight;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (p / STAGE_COUNT) * travel, behavior: smooth ? "smooth" : "auto" });
  }

  const introFade = 1 - clamp((progress - 0.12) / 0.35, 0, 1);
  const stageIndex = clamp(Math.floor(progress), 0, STAGE_COUNT - 1);
  const milestone = MILESTONES[stageIndex];
  const cardVisible = progress > 0.35;
  const isComplete = progress > 3.92;

  return (
    <section ref={sectionRef} aria-label="Watch a house get built, milestone by milestone" className="relative h-[460vh]">
      <div className="sky sticky top-0 h-svh overflow-hidden">
        <canvas
          ref={canvasRef}
          aria-hidden
          className={`absolute inset-0 h-full w-full cursor-grab touch-pan-y transition-opacity duration-1000 active:cursor-grabbing ${status === "ready" ? "opacity-100" : "opacity-0"}`}
        />
        {/* Keeps the copy readable over the scene: a top wash on phones, a left wash on desktop. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-[var(--sky-top)] via-[var(--sky-top)]/80 to-transparent lg:inset-y-0 lg:right-auto lg:h-full lg:w-[58%] lg:bg-gradient-to-r lg:from-[var(--sky-top)] lg:via-[var(--sky-top)]/70" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-paper/70 to-transparent" />

        <div className="pointer-events-none relative mx-auto flex h-full max-w-7xl flex-col px-5 pt-24 pb-36 sm:px-8 lg:justify-center lg:pt-16 lg:pb-16">
          {/* Intro copy, fades as the build starts. */}
          <div
            style={{ opacity: introFade, transform: `translateY(${(1 - introFade) * -24}px)` }}
            className={`max-w-xl ${introFade < 0.05 ? "invisible" : ""}`}
          >
            <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-brick">
              <span aria-hidden className="h-px w-8 bg-brick" />
              Contracts for building a house
            </p>
            <h1 className="mt-5 font-display text-[clamp(2.9rem,8vw,6.6rem)] leading-[0.92] tracking-tight text-ink">
              The wall moved.
              <br />
              <em className="text-brick">Who pays?</em>
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-ink/75 sm:mt-6 sm:text-lg">
              BudgetBrick puts the owner and the contractor on one signed baseline. Every change gets a price,
              a reason and two approvals before a single brick moves.
            </p>
            <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-2 sm:mt-8 sm:gap-3">
              <Link href="/signup" className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm sm:px-6 sm:py-3 font-medium text-paper transition-colors hover:bg-brick focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blueprint">
                Start a project <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <button
                type="button"
                onClick={() => scrollToProgress(1, true)}
                className="rounded-full border border-ink/25 bg-paper/50 px-5 py-2.5 text-sm sm:px-6 sm:py-3 font-medium text-ink backdrop-blur-sm transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blueprint"
              >
                Watch it get built
              </button>
            </div>
          </div>

          {/* The milestone the house has reached, as it would appear in the app. */}
          <article
            aria-live="polite"
            className={`absolute left-5 right-5 top-24 max-w-sm rounded-2xl border border-ink/10 bg-paper/80 p-5 shadow-[0_24px_60px_-30px_rgba(60,30,10,0.45)] backdrop-blur-md transition-all duration-500 sm:left-8 sm:p-6 lg:top-1/2 lg:-translate-y-1/2 ${cardVisible ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
          >
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
              Milestone {String(stageIndex + 1).padStart(2, "0")} / 04
            </p>
            <h2 className="mt-2 font-display text-4xl leading-none text-ink sm:text-5xl">{milestone.name}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted sm:mt-3">{milestone.scope}</p>
            <div className="mt-3 flex items-end justify-between gap-3 border-t sm:mt-5 border-dashed border-line pt-4">
              <span className="text-xs text-muted">Agreed price</span>
              <span className="font-mono tabular text-xl font-semibold text-ink">{formatRs(milestone.amount)}</span>
            </div>
            <p className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${isComplete ? "bg-ok-soft text-ok" : milestone.tone}`}>
              {stageIndex === 3 && !isComplete ? <Lock className="h-3 w-3" aria-hidden /> : null}
              {isComplete ? "Handover · settlement ready to sign" : milestone.status}
            </p>
            <p className="mt-3 hidden gap-2 text-xs leading-relaxed text-muted sm:flex">
              <Camera className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              {isComplete ? "Every quote, photo and payment rolled into one final settlement" : milestone.proof}
            </p>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-muted/80 sm:mt-4">Sample project · 10 marla, DHA Ph-2</p>
          </article>
        </div>

        {status === "ready" ? (
          <p className="pointer-events-none absolute right-6 top-24 hidden items-center gap-2 text-xs text-ink/70 lg:flex">
            <Hand className="h-4 w-4" aria-hidden /> Drag to turn the house
          </p>
        ) : null}

        <p
          aria-hidden
          style={{ opacity: introFade }}
          className="pointer-events-none absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-ink/60 lg:flex"
        >
          Scroll to build
          <span className="h-8 w-px animate-pulse bg-ink/40" />
        </p>

        {/* Milestone scrubber: the same four stages every BudgetBrick contract uses. */}
        <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-ink/10 bg-paper/75 p-4 shadow-[0_20px_50px_-30px_rgba(60,30,10,0.5)] backdrop-blur-md sm:inset-x-auto sm:right-8 sm:bottom-8 sm:w-[24rem] sm:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="milestone-scrub" className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
              Build stage
            </label>
            <span className="font-display text-2xl italic text-brick">{isComplete ? "Handed over" : milestone.name}</span>
          </div>
          <input
            id="milestone-scrub"
            type="range"
            min={0}
            max={STAGE_COUNT}
            step={0.01}
            value={progress}
            aria-valuetext={isComplete ? "Handed over" : milestone.name}
            onChange={(event) => scrollToProgress(Number(event.target.value), false)}
            className="scrub mt-3 w-full"
          />
          <div className="mt-2 grid grid-cols-4 text-[10px] uppercase tracking-wider text-muted">
            {MILESTONES.map((m, i) => (
              <button
                key={m.name}
                type="button"
                onClick={() => scrollToProgress(i + 0.75, true)}
                className={`truncate text-left transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-blueprint ${i === stageIndex ? "text-ink" : ""}`}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>

        {status === "failed" ? (
          <p className="absolute bottom-40 right-8 max-w-xs text-sm text-muted">
            Your browser could not start the 3D view. Everything below still works.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function readProgress(section: HTMLElement) {
  const rect = section.getBoundingClientRect();
  const travel = section.offsetHeight - window.innerHeight;
  if (travel <= 0) return 0;
  return clamp(-rect.top / travel, 0, 1) * STAGE_COUNT;
}
