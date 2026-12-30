"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * New landing · 2. Platform strip (SITE-COPY.md §2), on Amplemarket's logo row: a label, then
 * equal cells divided by hairlines that fade at the ends, marks centred and muted.
 * Motion (once): the marks settle in from a slight spread and blur, then thin indigo→gold
 * lines draw from each cell down into one pill: "One view of all your advertising".
 * Wordmarks are set in type until official logo files are supplied.
 */
const CELLS = [
  { name: "Google Ads", note: null },
  { name: "Meta Ads", note: null },
  { name: "ChatGPT Ads", note: null },
  { name: "More platforms", note: "as they open" },
];
const SPREAD = [-28, -10, 10, 28]; // px each mark starts away from its cell centre

export function PlatformStrip() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 78%", once: true } });
        tl.from("[data-pl-mark]", { x: (i) => SPREAD[i], autoAlpha: 0, filter: "blur(8px)", duration: 0.8, ease: "power3.out", stagger: 0.06 })
          .from("[data-pl-line]", { strokeDashoffset: 1, duration: 0.7, ease: "power2.inOut", stagger: 0.05 }, "-=0.25")
          .from("[data-pl-pill]", { autoAlpha: 0, y: 10, scale: 0.94, duration: 0.5, ease: "back.out(1.8)" }, "-=0.2");
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="platforms-title" className="relative bg-bg pb-section pt-4">
      <div className="mx-auto max-w-[1104px] px-6">
        <p id="platforms-title" className="text-center text-small text-ink-muted">
          Works across the platforms you already advertise on
        </p>
        <ul className="mt-6 grid grid-cols-2 border-y border-line sm:grid-cols-4 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
          {CELLS.map((c, i) => (
            <li
              key={c.name}
              className={`flex h-24 flex-col items-center justify-center ${i ? "sm:border-l sm:border-line" : ""} ${i % 2 ? "border-l border-line" : ""} ${i > 1 ? "border-t border-line sm:border-t-0" : ""}`}
            >
              <span data-pl-mark className="flex flex-col items-center">
                <span className={`text-[22px] font-semibold tracking-[-0.03em] ${c.note ? "text-ink/40" : "text-ink/75"}`}>{c.name}</span>
                {c.note && <span className="text-caption text-ink-muted">{c.note}</span>}
              </span>
            </li>
          ))}
        </ul>

        {/* converging lines: from each cell's centre down into one pill (desktop) */}
        <div aria-hidden="true" className="relative hidden h-[88px] sm:block">
          <svg viewBox="0 0 1000 88" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
            <defs>
              <linearGradient id="pl-grad" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#373b8b" stopOpacity="0.45" />
                <stop offset="1" stopColor="#d0ae3e" stopOpacity="0.85" />
              </linearGradient>
            </defs>
            {[125, 375, 625, 875].map((x) => (
              <path
                key={x}
                data-pl-line
                d={`M${x},0 C${x},48 500,40 500,88`}
                stroke="url(#pl-grad)"
                strokeWidth="1.25"
                vectorEffect="non-scaling-stroke"
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset="0"
              />
            ))}
          </svg>
        </div>
        <div className="flex justify-center sm:-mt-px">
          <span
            data-pl-pill
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-raised px-4 py-2 text-small font-medium shadow-[0_0_0_1px_var(--color-line),0_12px_28px_-16px_rgb(43_46_112/0.45)] sm:mt-0"
          >
            <span className="size-2 rounded-full bg-gold" />
            One view of all your advertising
          </span>
        </div>
      </div>
    </section>
  );
}
