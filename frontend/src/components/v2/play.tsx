"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A tiny clip clock for the landing's live dashboard pieces (FeatureArt cards, StageScenes).
 * Returns ms into the loop while playing, or null at rest (the finished still).
 * - "hover": plays while the nearest `.group` is hovered or focused (small cards).
 * - "view": plays while on screen, from the start each time it comes into view (the big stages).
 * Reduced motion: never plays.
 */
export function usePlay(loop: number, mode: "hover" | "view" = "hover") {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let start = 0;
    const tick = (now: number) => {
      setT((now - start) % loop);
      raf = requestAnimationFrame(tick);
    };
    const on = () => {
      cancelAnimationFrame(raf);
      start = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      setT(null);
    };

    if (mode === "view") {
      const io = new IntersectionObserver(([e]) => (e.isIntersecting ? on() : stop()), { threshold: 0.35 });
      io.observe(el);
      return () => {
        io.disconnect();
        cancelAnimationFrame(raf);
      };
    }

    const card = el.closest<HTMLElement>(".group");
    if (!card) return;
    const off = (e: Event) => {
      if (e.type === "focusout" && card.contains((e as FocusEvent).relatedTarget as Node)) return;
      stop();
    };
    card.addEventListener("pointerenter", on);
    card.addEventListener("pointerleave", off);
    card.addEventListener("focusin", on);
    card.addEventListener("focusout", off);
    return () => {
      cancelAnimationFrame(raf);
      card.removeEventListener("pointerenter", on);
      card.removeEventListener("pointerleave", off);
      card.removeEventListener("focusin", on);
      card.removeEventListener("focusout", off);
    };
  }, [loop, mode]);
  return [ref, t] as const;
}

/** 0→1 between start and start+dur (eased out); 1 at rest */
export const prog = (t: number | null, start: number, dur: number) => {
  if (t === null) return 1;
  const x = Math.min(1, Math.max(0, (t - start) / dur));
  return 1 - Math.pow(1 - x, 3);
};
/** true from `ms` on (and at rest) */
export const from = (t: number | null, ms: number) => t === null || t >= ms;
export const inr = (v: number, d = 0) => "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });

/** opens by growing in height (no fade) */
export function Grow({ open, children, className = "" }: { open: boolean; children: ReactNode; className?: string }) {
  return (
    <div
      className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${className}`}
      style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
