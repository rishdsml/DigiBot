"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/**
 * Product clips for the feature thumbnails: each is the product doing its one thing, as a short
 * loop (about 3-4 s, then a hold). A clip plays only while its card is on screen, restarts when
 * the card is hovered, and under reduced motion shows its finished frame and never moves.
 * Figures are the sample account's (SITE-COPY.md), the same ones the cards showed before.
 */
type Build = (q: (s: string) => Element[], root: HTMLElement) => gsap.core.Timeline;

function useClip(build: Build) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const el = root.current!;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = build(gsap.utils.selector(el), el);
        tl.repeat(-1).repeatDelay(1.4).pause(0);
        // visibility from the browser itself, so pinned sections (which shift positions) never confuse it
        const io = new IntersectionObserver(([e]) => (e.isIntersecting ? tl.play() : tl.pause()), { threshold: 0.4 });
        io.observe(el);
        const card = el.closest("[data-ch-card]");
        const restart = () => tl.restart();
        card?.addEventListener("mouseenter", restart);
        return () => {
          card?.removeEventListener("mouseenter", restart);
          io.disconnect();
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );
  return root;
}

const count = (el: Element | undefined, from: number, to: number, fmt: (n: number) => string) => {
  const o = { v: from };
  return gsap.to(o, { v: to, duration: 1, ease: "power2.out", onStart: () => el && (el.textContent = fmt(from)), onUpdate: () => el && (el.textContent = fmt(o.v)) });
};
const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const card = "rounded-xl bg-raised p-4 shadow-[0_12px_28px_-16px_rgb(43_46_112/0.4)]";

/* See · The money first: three platforms pour into one total, then the results follow */
export function MoneyClip() {
  const root = useClip((q) =>
    gsap
      .timeline()
      .fromTo(q("[data-p]"), { x: (i) => [-28, 0, 28][i], y: -10, autoAlpha: 0 }, { x: 0, y: 0, autoAlpha: 1, duration: 0.5, ease: "power3.out", stagger: 0.1 })
      .add(count(q("[data-n]")[0], 0, 105000, inr), 0.3)
      .fromTo(q("[data-sub]"), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power3.out" }, 1.1),
  );
  return (
    <div ref={root} className={card}>
      <div className="flex items-center justify-between">
        <p className="text-caption text-ink-muted">Ad spend · last 7 days</p>
        <span className="flex -space-x-1.5">
          {["G", "M", "C"].map((p) => (
            <span key={p} data-p className="grid size-5 place-items-center rounded-full bg-[#e3eaf6] text-[9px] font-semibold text-indigo ring-2 ring-raised">
              {p}
            </span>
          ))}
        </span>
      </div>
      <p data-n className="num-light mt-1 text-[28px] leading-none text-indigo-deep tabular-nums">₹1,05,000</p>
      <p data-sub className="mt-2 text-caption text-ink-muted">300 conversions · ₹350 each</p>
    </div>
  );
}

/* See · Good or bad: the cost per conversion falls, the line follows it down, the verdict lands */
export function VerdictClip() {
  const root = useClip((q) => {
    const line = q("[data-line]")[0] as SVGPathElement;
    const len = line.getTotalLength();
    return gsap
      .timeline()
      .fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" })
      .add(count(q("[data-n]")[0], 380, 350, inr), 0.1)
      .fromTo(q("[data-dot]"), { scale: 0 }, { scale: 1, duration: 0.3, ease: "back.out(3)", transformOrigin: "center" }, 1.05)
      .fromTo(q("[data-badge]"), { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: "back.out(2.2)" }, 1.15);
  });
  return (
    <div ref={root} className={card}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-caption text-ink-muted">Cost per conversion</p>
          <p data-n className="num-light mt-1 text-[28px] leading-none tabular-nums">₹350</p>
        </div>
        <svg viewBox="0 0 96 36" className="h-9 w-24" fill="none" aria-hidden="true">
          <path data-line d="M2 8 C 20 6, 30 14, 44 16 S 70 26, 86 30" stroke="#2f6150" strokeWidth="2" strokeLinecap="round" />
          <circle data-dot cx="86" cy="30" r="3.5" fill="#2f6150" stroke="#fdfdfe" strokeWidth="2" />
        </svg>
      </div>
      <span data-badge className="badge badge-stable mt-2 inline-block">Down 8% · Improving</span>
    </div>
  );
}

/* Act · Morning brief: the message arrives, reads in line by line, and is marked read */
export function BriefClip() {
  const root = useClip((q) =>
    gsap
      .timeline()
      .fromTo(q("[data-msg]"), { y: -14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, ease: "power3.out" })
      .fromTo(q("[data-ln]"), { autoAlpha: 0, x: -6 }, { autoAlpha: 1, x: 0, duration: 0.3, ease: "power2.out", stagger: 0.35 }, 0.35)
      .fromTo(q("[data-ticks]"), { color: "#8a8b94" }, { color: "#53bdeb", duration: 0.3 }, "+=0.3"),
  );
  return (
    <div ref={root}>
      <div data-msg className="rounded-xl bg-raised p-3 shadow-[0_12px_28px_-16px_rgb(43_46_112/0.4)]">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold">Morning brief</p>
          <p className="text-[10px] text-ink-muted">8:00 am</p>
        </div>
        <p data-ln className="mt-1 text-[11px] text-ink-muted">Yesterday: ₹15,400 spent · 44 conversions</p>
        <p data-ln className="mt-2 text-[11px] font-medium">3 things need your attention.</p>
        <p data-ln className="mt-1 text-[10px] leading-[14px] text-ink-muted">1. Diploma Courses: spend without conversions</p>
        <p data-ticks className="mt-1 text-right text-[10px]" aria-hidden="true">✓✓</p>
      </div>
    </div>
  );
}

/* Act · Spend that isn't paying back: Campaign C's spend fills, the part above the account
   average separates out, and the estimate counts up */
export function AvoidableClip() {
  const root = useClip((q) =>
    gsap
      .timeline()
      .fromTo(q("[data-bar]"), { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: "power3.out", transformOrigin: "left" })
      .fromTo(q("[data-over]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.9)
      .fromTo(q("[data-est]"), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power3.out" }, 1.1)
      .add(count(q("[data-n]")[0], 0, 5500, (n) => "Up to " + inr(n)), 1.2),
  );
  return (
    <div ref={root} className="rounded-xl bg-raised p-3 shadow-[0_12px_28px_-16px_rgb(43_46_112/0.4)]">
      <div className="flex items-center gap-2">
        <span className="badge bg-[#f6d9d4] !py-0 text-[10px] text-[#8f2f22]">Needs investigation</span>
        <span className="text-[10px] text-ink-muted">Campaign C · ₹16,000</span>
      </div>
      <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-surface">
        <div data-bar className="flex h-full">
          <span className="h-full bg-indigo" style={{ width: `${(10500 / 16000) * 100}%` }} />
          <span data-over className="h-full flex-1 bg-[repeating-linear-gradient(135deg,#c2412d_0_4px,#e8a597_4px_8px)]" />
        </div>
      </div>
      <div data-est className="mt-2.5 rounded-lg bg-butter/50 px-2.5 py-2">
        <p className="text-[10px] text-gold-text">Potentially avoidable spend</p>
        <p data-n className="text-[15px] leading-tight tabular-nums">Up to ₹5,500</p>
      </div>
    </div>
  );
}

/* Ask · You see it working: each step runs then ticks off, then the finding appears */
const STEPS = ["Checking campaign spend", "Looking at ad groups", "Comparing keywords"];
export function StepsClip() {
  const root = useClip((q) => {
    const tl = gsap.timeline();
    tl.set(q("[data-tick]"), { scale: 0, autoAlpha: 0 }).set(q("[data-spin]"), { autoAlpha: 0 }).set(q("[data-step]"), { autoAlpha: 0, y: 4 }).set(q("[data-answer]"), { autoAlpha: 0, y: 6 });
    STEPS.forEach((_, i) => {
      const at = i * 0.65;
      tl.to(q("[data-step]")[i], { autoAlpha: 1, y: 0, duration: 0.25 }, at)
        .to(q("[data-spin]")[i], { autoAlpha: 1, duration: 0.1 }, at)
        .to(q("[data-spin]")[i], { autoAlpha: 0, duration: 0.1 }, at + 0.55)
        .to(q("[data-tick]")[i], { scale: 1, autoAlpha: 1, duration: 0.25, ease: "back.out(3)" }, at + 0.55);
    });
    return tl.to(q("[data-answer]"), { autoAlpha: 1, y: 0, duration: 0.4, ease: "power3.out" }, "+=0.15");
  });
  return (
    <div ref={root} className={`${card} text-caption`}>
      {STEPS.map((s) => (
        <p key={s} data-step className="flex items-center gap-2 py-1 text-ink-muted">
          <span className="relative grid size-4 place-items-center">
            <span data-spin className="onb-spinner absolute !size-3" />
            <span data-tick className="grid size-4 place-items-center rounded-full bg-mint text-[10px] text-mint-text">✓</span>
          </span>
          {s}…
        </p>
      ))}
      <p data-answer className="mt-2 border-t border-line pt-2 text-ink">One ad group accounts for most of the increase.</p>
    </div>
  );
}

/* Ask · From what to why: the conversation moves from what, to why, to what to fix */
const QS = [
  ["Which campaign is my most expensive?", "Reporting"],
  ["Why is it so expensive?", "Diagnosis"],
  ["What should I fix first?", "Diagnosis"],
] as const;
export function WhyClip({ Tag }: { Tag: (p: { kind: "Reporting" | "Diagnosis" }) => React.ReactNode }) {
  const root = useClip((q) => {
    const tl = gsap.timeline();
    q("[data-q]").forEach((el, i) => {
      const text = el.querySelector("[data-t]")!;
      const full = QS[i][0];
      const o = { n: 0 };
      tl.fromTo(el, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power3.out" }, i * 1)
        .fromTo(o, { n: 0 }, { n: full.length, duration: 0.6, ease: "none", onUpdate: () => (text.textContent = full.slice(0, Math.round(o.n))) }, i * 1 + 0.1)
        .fromTo(el.querySelector("[data-k]"), { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: 0.25, ease: "back.out(2.5)" }, i * 1 + 0.7);
    });
    return tl;
  });
  return (
    <div ref={root} className="flex flex-col gap-1.5 text-caption">
      {QS.map(([text, k]) => (
        <p key={text} data-q className="flex items-center justify-between gap-2 rounded-lg bg-raised px-3 py-2 shadow-[0_8px_20px_-14px_rgb(43_46_112/0.4)]">
          <span data-t className="truncate">{text}</span>
          <span data-k>
            <Tag kind={k} />
          </span>
        </p>
      ))}
    </div>
  );
}
