"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Snippet } from "./Snippet";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Showcase chapter, shared by the three showcases: index numeral, gold-ruled eyebrow, heading,
 * body with inline stats; the product on a dotted surface stage;
 * two sub-feature cards with mini UIs; a row of four one-liners.
 * The stage child receives scroll entry via [data-stage-in] hooks it animates itself.
 */
/* One gradient per chapter, each its own mix of the palette (mint, sky, cornflower, butter, steel,
   a deep indigo tint), in large soft fields like the reference; grain laid over it below. */
const STAGES = [
  // See: mint rising from the left, sky and cornflower from the right
  "radial-gradient(65% 95% at 0% 90%, #bfe0d1 0%, rgba(191,224,209,0) 72%), radial-gradient(70% 100% at 100% 10%, #a6bde8 0%, rgba(166,189,232,0) 70%), radial-gradient(60% 70% at 75% 100%, #c4def6 0%, rgba(196,222,246,0) 70%), #e8f0f2",
  // Act: butter from the right, cornflower from the left, a gold warmth at the foot
  "radial-gradient(70% 100% at 100% 40%, #f3e5ae 0%, rgba(243,229,174,0) 72%), radial-gradient(65% 95% at 0% 20%, #b9cff0 0%, rgba(185,207,240,0) 70%), radial-gradient(50% 60% at 60% 110%, #ecd793 0%, rgba(236,215,147,0) 70%), #eef0f3",
  // Ask: deep cornflower-indigo from the top right, butter from the bottom left, steel between
  "radial-gradient(70% 100% at 100% 0%, #8fa4e2 0%, rgba(143,164,226,0) 70%), radial-gradient(65% 95% at 0% 100%, #f3e5ae 0%, rgba(243,229,174,0) 72%), radial-gradient(60% 70% at 30% 20%, #d6dde7 0%, rgba(214,221,231,0) 70%), #e4e9f3",
];
/* monochrome noise: each speck a grey from dark to light with its own alpha, so it reads on any colour */
export const GRAIN_FINE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3CfeComponentTransfer%3E%3CfeFuncA type='table' tableValues='0 0.9'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E")`;

/** The stage's film: the dashboard, filmed, rising from the stage's lower edge like a screen. */
export function StageFilm({ id }: { id: string }) {
  return (
    <div className="aspect-[880/495] overflow-hidden rounded-t-[16px] bg-raised shadow-[0_0_0_1px_rgb(35_36_46/0.06)]">
      <Snippet id={id} />
    </div>
  );
}

export type ChapterProps = {
  id: string;
  eyebrow: string;
  title: ReactNode;
  body: string;
  stats: [string, string][];
  stageBg: string;
  ask: string;
  stage: ReactNode;
  cards: { title: string; body: string; ui: ReactNode; id?: string }[];
  oneLiners: [string, string][];
};

export function Chapter({ id, eyebrow, title, body, ask, stage, cards, oneLiners }: ChapterProps) {
  const root = useRef<HTMLElement>(null);

  // The stage never needs scrolling: on desktop the product mock scales down until the whole
  // stage fits inside one screen under the nav (its layout height shrinks with it).
  useEffect(() => {
    const stage = root.current?.querySelector<HTMLElement>("[data-ch-stage]");
    const panel = stage?.querySelector<HTMLElement>("[data-ch-fit]");
    if (!stage || !panel) return;
    const fit = () => {
      panel.style.transform = "";
      panel.style.marginBottom = "";
      if (window.innerWidth < 1024) return;
      const h = panel.offsetHeight;
      const chrome = stage.offsetHeight - h; // the stage's own padding around the mock
      const room = window.innerHeight - 112 - chrome; // under the nav, inside one screen
      const s = Math.max(0.6, Math.min(1, room / h));
      if (s < 1) {
        panel.style.transform = `scale(${s})`;
        panel.style.marginBottom = `${-(h * (1 - s))}px`;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(panel);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const st = (t: string) => ({ trigger: root.current!.querySelector(t), start: "top 78%", once: true });
        gsap.from("[data-ch-head] > *", { autoAlpha: 0, y: 20, duration: 0.7, ease: "power3.out", stagger: 0.08, scrollTrigger: st("[data-ch-head]") });
        gsap.from("[data-ch-panel]", { autoAlpha: 0, y: 48, duration: 0.9, ease: "power3.out", scrollTrigger: st("[data-ch-stage]") });
        gsap.from("[data-ch-card]", { autoAlpha: 0, y: 20, duration: 0.6, ease: "power3.out", stagger: 0.1, scrollTrigger: st("[data-ch-cards]") });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id={`pillar-${id}`} aria-labelledby={`pillar-${id}-title`} className="scroll-mt-24 border-t border-line bg-bg py-section">
      <div className="mx-auto max-w-[1104px] px-6">
        {/* heading left, body right: the text spans the stage's width instead of a narrow column over it */}
        <div data-ch-head className="grid gap-x-12 lg:grid-cols-[7fr_5fr] lg:items-end">
          <div>
            <p className="text-caption font-medium uppercase tracking-[0.08em] text-gold-text">{eyebrow}</p>
            <h2 id={`pillar-${id}-title`} className="mt-4 text-pretty text-h2">
              {title}
            </h2>
          </div>
          <p className="mt-5 max-w-[560px] text-body text-ink-muted lg:mt-0">{body}</p>
        </div>

        {/* stage: the product on our surface grid (no gradient wash, no floating question chip) */}
        <div
          data-ch-stage
          data-ask={ask}
          className="relative mt-12 overflow-hidden rounded-[28px] px-4 pb-10 pt-10 sm:px-12 sm:pt-14 md:pb-0"
          style={{ background: STAGES[({ see: 0, act: 1, ask: 2 } as Record<string, number>)[id] ?? 0] }}
        >
          {/* visible film grain over the gradient, as in the reference: fine light-and-dark specks, under the piece */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.9] mix-blend-soft-light" style={{ backgroundImage: GRAIN_FINE, backgroundSize: "200px 200px" }} />
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.32]" style={{ backgroundImage: GRAIN_FINE, backgroundSize: "200px 200px" }} />
          <div data-ch-panel className="relative mx-auto max-w-[880px]">
            <div data-ch-fit className="origin-top">{stage}</div>
          </div>
        </div>
        {/* sub-feature cards: text left, a piece of the dashboard right, still until hovered (FeatureArt).
            Two cards share the row; a single card runs the full width. */}
        <div data-ch-cards className="mt-4 grid gap-4 md:grid-cols-2">
          {cards.map((c) => (
            <article
              key={c.title}
              id={c.id}
              data-ch-card
              className={`group grid scroll-mt-28 items-center gap-6 rounded-[24px] bg-surface/70 p-6 transition-colors duration-300 hover:bg-surface sm:p-7 ${
                cards.length === 1 ? "md:col-span-2 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-12" : "sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]"
              }`}
            >
              <div>
                <h3 className="text-[19px] font-medium tracking-[-0.01em]">{c.title}</h3>
                <p className="mt-2 text-small text-ink-muted">{c.body}</p>
              </div>
              <div aria-hidden="true" className="flex min-h-[152px] items-center justify-center sm:justify-end">
                {c.ui}
              </div>
            </article>
          ))}
        </div>

        {/* four one-liners */}
        <ul className="mt-10 grid gap-x-12 gap-y-4 border-t border-line pt-8 sm:grid-cols-2">
          {oneLiners.map(([k, v]) => (
            <li key={k} className="text-body">
              <span className="font-medium">{k}</span> <span className="text-ink-muted">{v}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
