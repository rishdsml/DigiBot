"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { HistoryLoop } from "../bento/HistoryLoop";
import { TraceLoop } from "../bento/TraceLoop";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * New landing · Tier 2 bento: supporting capabilities in compact cards (the previous
 * version's bento format). Business profile · Trends and comparisons · Evidence behind
 * recommendations · Campaign drill-down. Each visual is a small loop that runs only while
 * visible (the History and Trace loops are reused). Figures are the PRD's sample account.
 */
function TrendsLoop() {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const cur = root.current!.querySelector<SVGPathElement>("[data-t-cur]")!;
      const len = cur.getTotalLength();
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.8, paused: true });
      tl.fromTo("[data-t-prev]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 })
        .fromTo(cur, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut" }, 0.2)
        .fromTo("[data-t-chip]", { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: "back.out(2)" }, 1.3)
        .to({}, { duration: 1 });
      const st = ScrollTrigger.create({ trigger: root.current, start: "top bottom", end: "bottom top", onToggle: (s) => (s.isActive ? tl.play() : tl.pause()) });
      return () => st.kill();
    },
    { scope: root },
  );
  return (
    <div ref={root} aria-hidden="true" className="relative h-[220px] rounded-md bg-raised p-5">
      <div className="flex items-center gap-3 text-caption">
        <span className="font-medium">Conversions</span>
        <span className="flex items-center gap-1 text-ink-muted">
          <span className="h-0.5 w-3 rounded bg-indigo" /> This week
        </span>
        <span className="flex items-center gap-1 text-ink-muted">
          <span className="h-0.5 w-3 rounded bg-ink/25" /> Previous week
        </span>
      </div>
      <svg viewBox="0 0 300 120" className="mt-3 h-[120px] w-full" fill="none" preserveAspectRatio="none">
        <path data-t-prev d="M4,78 C40,74 70,80 110,72 S180,70 220,74 S280,70 296,72" stroke="rgb(35 36 46 / 0.25)" strokeWidth="2" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <path data-t-cur d="M4,82 C40,76 70,70 110,62 S180,46 220,40 S280,30 296,26" stroke="#373b8b" strokeWidth="2.4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span data-t-chip className="absolute bottom-5 right-5 rounded-full bg-mint px-3 py-1 text-caption text-mint-text">
        Conversions up, spend steady
      </span>
    </div>
  );
}

function DrillLoop() {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6, paused: true, defaults: { ease: "power3.out" } });
      tl.set("[data-dr-lvl]", { height: 0, autoAlpha: 0 })
        .to("[data-dr-row='0']", { backgroundColor: "rgb(55 59 139 / 0.06)", duration: 0.25 }, 0.3)
        .to("[data-dr-lvl='1']", { height: "auto", autoAlpha: 1, duration: 0.4 }, 0.45)
        .to("[data-dr-row='1']", { backgroundColor: "rgb(55 59 139 / 0.06)", duration: 0.25 }, 1.1)
        .to("[data-dr-lvl='2']", { height: "auto", autoAlpha: 1, duration: 0.4 }, 1.25)
        .to({}, { duration: 1.2 })
        .to("[data-dr-lvl]", { height: 0, autoAlpha: 0, duration: 0.35, ease: "power2.in" })
        .to("[data-dr-row]", { backgroundColor: "rgb(55 59 139 / 0)", duration: 0.2 }, "<");
      const st = ScrollTrigger.create({ trigger: root.current, start: "top bottom", end: "bottom top", onToggle: (s) => (s.isActive ? tl.play() : tl.pause()) });
      return () => st.kill();
    },
    { scope: root },
  );
  const row = "flex items-center justify-between rounded-md px-3 py-2 text-caption";
  return (
    <div ref={root} aria-hidden="true" className="h-[220px] overflow-hidden rounded-md bg-raised p-4">
      <div data-dr-row="0" className={row}>
        <span className="font-medium">Campaign A</span>
        <span className="tabular-nums text-ink-muted">₹60,000 · 170 · ₹353</span>
      </div>
      <div data-dr-lvl="1" className="overflow-hidden" style={{ height: 0 }}>
        <div data-dr-row="1" className={`${row} ml-4`}>
          <span>
            <span className="text-ink-muted">Ad group · </span>
            <span className="font-medium">cost per click ₹19 → ₹46</span>
          </span>
        </div>
        <div className={`${row} ml-4 text-ink-muted`}>Other ad groups · steady</div>
      </div>
      <div data-dr-lvl="2" className="overflow-hidden" style={{ height: 0 }}>
        <div className={`${row} ml-8 bg-butter/50`}>
          <span>
            <span className="text-ink-muted">Keyword · </span>
            <span className="font-medium">most of the spend, highest price per click</span>
          </span>
        </div>
      </div>
      <div className={row}>
        <span className="font-medium">Campaign B</span>
        <span className="tabular-nums text-ink-muted">₹29,000 · 100 · ₹290</span>
      </div>
      <div className={row}>
        <span className="font-medium">Campaign C</span>
        <span className="tabular-nums text-ink-muted">₹16,000 · 30 · ₹533</span>
      </div>
    </div>
  );
}

const CARDS = [
  { title: "It understands your business first", body: "Before it advises, it learns what normal looks like for you: your objective, your budgets, your busy and quiet periods.", ui: <HistoryLoop />, span: "lg:col-span-5" },
  { title: "Trends and comparisons", body: "See any metric day by day, against the previous period, so the day something changed is obvious.", ui: <TrendsLoop />, span: "lg:col-span-7" },
  { title: "Evidence behind every recommendation", body: "Open any recommendation to see the data and the analysis that produced it.", ui: <TraceLoop />, span: "lg:col-span-7" },
  { title: "From account to keyword", body: "Open a campaign into its ad groups and keywords to see exactly where the money goes.", ui: <DrillLoop />, span: "lg:col-span-5" },
];

export function Capabilities() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-cap]", { autoAlpha: 0, y: 24, duration: 0.7, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 72%", once: true } });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="cap-title" className="border-t border-line bg-bg py-section">
      <div className="mx-auto max-w-[1104px] px-6">
        <h2 id="cap-title" className="mx-auto max-w-[640px] text-balance text-center text-[clamp(28px,2.8vw,40px)] leading-[1.1] tracking-[-0.03em]">
          Built to show you why, not just what
        </h2>
        <div className="mt-12 grid gap-4 lg:grid-cols-12">
          {CARDS.map((c) => (
            <article key={c.title} data-cap className={`bento-card flex flex-col transition-transform duration-300 hover:-translate-y-0.5 ${c.span}`}>
              {c.ui}
              <h3 className="mt-6 text-h3">{c.title}</h3>
              <p className="mt-2 max-w-md text-small text-ink-muted">{c.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
