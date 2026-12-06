"use client";

import { useEffect, useRef, useState } from "react";
import type { HouseScene } from "@/components/landing/house-scene";

const STAGES = ["Foundation", "Grey structure", "Plaster", "Finishing", "Handed over"] as const;
const BUILD_MS = 10_000;
const PANEL_QUERY = "(min-width: 1024px)"; // the side panel only shows from Tailwind's lg breakpoint

/** The landing-page house, building itself once on the sign-in panel, then resting finished. */
export function AuthHouse() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !window.matchMedia(PANEL_QUERY).matches) return;
    let disposed = false;
    let frame = 0;
    let cleanup = () => {};

    import("@/components/landing/house-scene")
      .then(({ HouseScene }) => {
        if (disposed) return;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const scene: HouseScene = new HouseScene(canvas, { reducedMotion, framing: "panel" });
        const html = document.documentElement;
        scene.setDark(html.classList.contains("dark"));
        const themeObserver = new MutationObserver(() => scene.setDark(html.classList.contains("dark")));
        themeObserver.observe(html, { attributes: true, attributeFilter: ["class"] });
        const onResize = () => scene.resize();
        window.addEventListener("resize", onResize);
        scene.setActive(true);

        const start = performance.now();
        const build = (now: number) => {
          const p = reducedMotion ? 4 : Math.min(4, ((now - start) / BUILD_MS) * 4);
          scene.setProgress(p);
          setStage(Math.min(4, Math.floor(p + 0.02)));
          if (p < 4) frame = requestAnimationFrame(build);
        };
        frame = requestAnimationFrame(build);

        cleanup = () => {
          cancelAnimationFrame(frame);
          themeObserver.disconnect();
          window.removeEventListener("resize", onResize);
          scene.dispose();
        };
        setReady(true);
      })
      .catch((error: unknown) => console.error("Sign-in 3D panel could not start", error));

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden
        className={`absolute inset-0 h-full w-full cursor-grab touch-pan-y transition-opacity duration-1000 active:cursor-grabbing ${ready ? "opacity-100" : "opacity-0"}`}
      />
      {ready ? (
        <p aria-live="polite" className="absolute top-11 right-10 font-mono text-xs uppercase tracking-widest text-brick">
          Milestone {Math.min(stage + 1, 4)} / 4 · {STAGES[stage]}
        </p>
      ) : null}
    </>
  );
}
