"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * New landing · Integrations (replaces the platform strip). Team request: a "connected layer"
 * diagram, rebuilt with our own data: the ad platforms on the left feed the DigitalMantra AI Agent
 * in the middle, which produces everything on the right. Lines draw in on entry, then a pulse
 * travels along each line while the section is on screen. Only real capabilities are listed.
 */
const SOURCES = [
  { l: "G", name: "Google Ads", sub: "Search · Display · YouTube", tile: "bg-[#e8f0fe] text-[#1a56c4]" },
  { l: "M", name: "Meta Ads", sub: "Facebook · Instagram", tile: "bg-[#e7ecfb] text-[#2f4fb8]" },
  { l: "C", name: "ChatGPT Ads", sub: "Conversational ads", tile: "bg-[#e3f1ec] text-[#1f6a52]" },
];

const OUTPUTS = [
  { name: "Intelligence dashboard", sub: "Performance and next steps in one view", icon: "M3 13h4v5H3zM9.5 8h4v10h-4zM16 3h4v15h-4z" },
  { name: "Reporting Agent", sub: "Finds significant changes", icon: "M4 15l5-5 3 3 6-7M14 6h4v4" },
  { name: "Diagnosis Agent", sub: "Investigates the likely cause", icon: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 20 20" },
  { name: "Morning brief", sub: "On WhatsApp before work", icon: "M4 5h16v11H9l-5 4z" },
  { name: "Ask in plain language", sub: "Answers from your own data", icon: "M8 9h8M8 13h5M5 4h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-6l-5 4v-4H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" },
];

// diagram coordinates (viewBox 1000 × 440); boxes are positioned in % of the same space
const VW = 1000;
const VH = 440;
const CX = 500;
const CY = 220;
const SRC_Y = [110, 220, 330];
const OUT_Y = [44, 132, 220, 308, 396];
const SRC_X = 270; // right edge of the source boxes
const OUT_X = 730; // left edge of the output boxes
const curve = (x1: number, y1: number, x2: number, y2: number) => `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`;
const IN_PATHS = SRC_Y.map((y) => curve(SRC_X, y, CX - 70, CY));
const OUT_PATHS = OUT_Y.map((y) => curve(CX + 70, CY, OUT_X, y));

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export function Integrations() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: "[data-int-diagram]", start: "top 75%", once: true }, defaults: { ease: "power3.out" } });
        tl.from("[data-int-head] > *", { autoAlpha: 0, y: 18, duration: 0.7, stagger: 0.08 }, 0)
          .from("[data-int-src]", { autoAlpha: 0, x: -24, duration: 0.6, stagger: 0.1 }, 0.2)
          .fromTo("[data-int-line='in']", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut", stagger: 0.08 }, 0.5)
          .from("[data-int-core]", { autoAlpha: 0, scale: 0.7, duration: 0.6, ease: "back.out(1.8)" }, 0.9)
          .fromTo("[data-int-line='out']", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut", stagger: 0.06 }, 1.2)
          .from("[data-int-out]", { autoAlpha: 0, x: 24, duration: 0.5, stagger: 0.08 }, 1.4);

        // pulses travel source → core → output while the diagram is on screen
        const pulse = gsap.timeline({ repeat: -1, paused: true });
        pulse
          .fromTo("[data-int-pulse='in']", { strokeDashoffset: 1.08 }, { strokeDashoffset: -0.08, duration: 1.4, ease: "none", stagger: 0.2 }, 0)
          .to("[data-int-core-ring]", { scale: 1.18, autoAlpha: 0, duration: 0.9, ease: "power2.out", transformOrigin: "50% 50%" }, 1.3)
          .set("[data-int-core-ring]", { scale: 1, autoAlpha: 0.6 })
          .fromTo("[data-int-pulse='out']", { strokeDashoffset: 1.08 }, { strokeDashoffset: -0.08, duration: 1.4, ease: "none", stagger: 0.12 }, 1.5);
        const st = ScrollTrigger.create({ trigger: "[data-int-diagram]", start: "top bottom", end: "bottom top", onToggle: (s) => (s.isActive ? pulse.play() : pulse.pause()) });
        return () => st.kill();
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="int-title" className="relative overflow-hidden bg-bg py-section">
      <div className="mx-auto max-w-[1104px] px-6">
        <div data-int-head className="mx-auto max-w-[720px] text-center">
          <p className="text-caption font-medium uppercase tracking-[0.08em] text-ink-muted">Connected</p>
          <h2 id="int-title" className="mt-4 text-balance text-h2">
            One intelligence layer across <span className="text-indigo">all your advertising.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[600px] text-body text-ink-muted">
            Connect Google Ads, Meta Ads and ChatGPT Ads once. Spend, results and costs come together in the same terms, then turn into reports,
            diagnoses and next steps you can act on.
          </p>
        </div>

        {/* desktop: the diagram */}
        <div data-int-diagram className="relative mx-auto mt-16 hidden aspect-[1000/440] w-full max-w-[1000px] lg:block">
          <svg aria-hidden="true" viewBox={`0 0 ${VW} ${VH}`} className="absolute inset-0 size-full" fill="none">
            {IN_PATHS.map((d) => (
              <g key={d}>
                <path data-int-line="in" d={d} pathLength={1} strokeDasharray="1" stroke="rgb(55 59 139 / 0.22)" strokeWidth="1.4" />
                <path data-int-pulse="in" d={d} pathLength={1} strokeDasharray="0.08 1" strokeDashoffset="1.08" stroke="#373b8b" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            ))}
            {OUT_PATHS.map((d) => (
              <g key={d}>
                <path data-int-line="out" d={d} pathLength={1} strokeDasharray="1" stroke="rgb(208 174 62 / 0.45)" strokeWidth="1.4" />
                <path data-int-pulse="out" d={d} pathLength={1} strokeDasharray="0.08 1" strokeDashoffset="1.08" stroke="#d0ae3e" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            ))}
          </svg>

          <p className="absolute left-0 top-[-28px] text-micro font-medium uppercase tracking-[0.08em] text-ink-muted">Your ad platforms</p>
          {SOURCES.map((s, i) => (
            <div
              key={s.name}
              data-int-src
              className="absolute left-0 flex w-[27%] -translate-y-1/2 items-center gap-3 rounded-2xl bg-raised p-3 pr-4 shadow-[0_0_0_1px_var(--color-line),0_16px_32px_-20px_rgb(43_46_112/0.35)]"
              style={{ top: `${(SRC_Y[i] / VH) * 100}%` }}
            >
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl text-[14px] font-semibold ${s.tile}`}>{s.l}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-small font-medium">{s.name}</span>
                <span className="block truncate text-caption text-ink-muted">{s.sub}</span>
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-mint-text">
                <span className="size-1.5 rounded-full bg-mint-text" />
                Connected
              </span>
            </div>
          ))}

          {/* the core */}
          <div data-int-core className="absolute left-1/2 top-1/2 grid size-[140px] -translate-x-1/2 -translate-y-1/2 place-items-center">
            <span data-int-core-ring className="absolute inset-0 rounded-[36px] border-2 border-indigo/40 opacity-60" />
            <span className="absolute inset-0 rounded-[36px] bg-[radial-gradient(circle_at_30%_25%,#4a4fa6,#2b2e70_70%)] shadow-[0_30px_60px_-24px_rgb(43_46_112/0.7)]" />
            <span className="relative flex flex-col items-center text-center text-raised">
              <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3,15 8,10 12,12 17,6 21,8" />
              </svg>
              <span className="mt-2 text-[13px] font-medium leading-tight">
                DigitalMantra
                <br />
                AI Agent
              </span>
            </span>
          </div>

          <p className="absolute right-0 top-[-28px] w-[27%] text-micro font-medium uppercase tracking-[0.08em] text-ink-muted">What you get</p>
          {OUTPUTS.map((o, i) => (
            <div
              key={o.name}
              data-int-out
              className="absolute right-0 flex w-[27%] -translate-y-1/2 items-center gap-3 rounded-2xl bg-raised p-2.5 pr-4 shadow-[0_0_0_1px_var(--color-line),0_16px_32px_-20px_rgb(43_46_112/0.35)]"
              style={{ top: `${(OUT_Y[i] / VH) * 100}%` }}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-butter/70 text-gold-text">
                <Icon d={o.icon} />
              </span>
              <span className="min-w-0">
                <span className="block text-small font-medium">{o.name}</span>
                <span className="block truncate text-caption text-ink-muted">{o.sub}</span>
              </span>
            </div>
          ))}
        </div>

        {/* smaller screens: the same three layers, stacked */}
        <div className="mx-auto mt-12 flex max-w-[440px] flex-col items-stretch gap-3 lg:hidden">
          {SOURCES.map((s) => (
            <div key={s.name} className="flex items-center gap-3 rounded-2xl bg-raised p-3 shadow-[0_0_0_1px_var(--color-line)]">
              <span className={`grid size-9 place-items-center rounded-xl text-[13px] font-semibold ${s.tile}`}>{s.l}</span>
              <span className="flex-1 text-small font-medium">{s.name}</span>
              <span className="text-[11px] text-mint-text">Connected</span>
            </div>
          ))}
          <span aria-hidden="true" className="mx-auto h-8 w-px bg-indigo/30" />
          <div className="rounded-2xl bg-indigo-deep p-4 text-center text-small font-medium text-raised">DigitalMantra AI Agent</div>
          <span aria-hidden="true" className="mx-auto h-8 w-px bg-gold/60" />
          {OUTPUTS.map((o) => (
            <div key={o.name} className="flex items-center gap-3 rounded-2xl bg-raised p-3 shadow-[0_0_0_1px_var(--color-line)]">
              <span className="grid size-9 place-items-center rounded-xl bg-butter/70 text-gold-text">
                <Icon d={o.icon} />
              </span>
              <span>
                <span className="block text-small font-medium">{o.name}</span>
                <span className="block text-caption text-ink-muted">{o.sub}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
