"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * New landing · 3. The questions (SITE-COPY.md §3). Amplemarket's language: centred heading,
 * a wide soft-gradient stage, white floating chips. The reader's own questions (PRD §1) settle
 * onto the stage and drift gently; the closing line answers them.
 */
const QUESTIONS: { q: string; x: string; y: string; tone: "ink" | "gold" | "indigo" }[] = [
  { q: "Where is my advertising money actually going?", x: "6%", y: "12%", tone: "indigo" },
  { q: "Which campaigns are bringing in results?", x: "56%", y: "8%", tone: "ink" },
  { q: "Which ones are spending without delivering?", x: "30%", y: "30%", tone: "gold" },
  { q: "Why has my cost per enquiry suddenly gone up?", x: "62%", y: "40%", tone: "gold" },
  { q: "Am I losing customers to poor bidding or targeting?", x: "4%", y: "52%", tone: "ink" },
  { q: "Where should I put more budget?", x: "40%", y: "68%", tone: "indigo" },
  { q: "What should I stop?", x: "72%", y: "76%", tone: "ink" },
];
const DOT = { ink: "bg-ink/40", gold: "bg-gold", indigo: "bg-indigo" } as const;

export function Questions() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-q]", {
          autoAlpha: 0,
          y: 24,
          scale: 0.96,
          filter: "blur(6px)",
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.12,
          scrollTrigger: { trigger: "[data-q-stage]", start: "top 72%", once: true },
        });
        gsap.utils.toArray<HTMLElement>("[data-q-float]").forEach((el, i) => {
          gsap.to(el, { y: i % 2 ? 8 : -8, duration: 3 + (i % 3) * 0.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: i * 0.3 });
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="questions-title" className="bg-bg pb-section">
      <div className="mx-auto max-w-[1104px] px-6">
        <header className="mx-auto max-w-[760px] text-center">
          <h2 id="questions-title" className="text-balance text-[clamp(30px,3.2vw,44px)] leading-[1.1] tracking-[-0.03em]">
            You have more advertising data than ever. The answers are still hard to find.
          </h2>
          <p className="mx-auto mt-6 max-w-[600px] text-balance text-lede text-ink-muted">
            Every platform has its own dashboard, its own reports and its own way of naming things. So the questions that matter to the
            business usually go unanswered.
          </p>
        </header>

        {/* stage */}
        <div
          data-q-stage
          className="relative mt-14 overflow-hidden rounded-[28px] p-6 sm:h-[460px] sm:p-0"
          style={{
            background:
              "radial-gradient(60% 70% at 15% 20%, rgba(243,229,174,0.85), transparent 70%), radial-gradient(60% 80% at 85% 80%, rgba(150,180,232,0.9), transparent 70%), linear-gradient(135deg, #eef2f9, #dfe7f4)",
          }}
        >
          {/* faint grid, as on Amplemarket's stages */}
          <div aria-hidden="true" className="absolute inset-0 opacity-50 [background-image:linear-gradient(rgb(255_255_255/0.5)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.5)_1px,transparent_1px)] [background-size:48px_48px]" />
          <ul className="relative flex flex-col gap-3 sm:absolute sm:inset-0 sm:block">
            {QUESTIONS.map((x) => (
              <li key={x.q} data-q className="sm:absolute" style={{ left: x.x, top: x.y }}>
                <span
                  data-q-float
                  className="inline-flex items-center gap-2.5 rounded-full bg-raised/95 py-2.5 pl-3 pr-5 text-small font-medium shadow-[0_0_0_1px_rgb(255_255_255/0.8),0_14px_32px_-16px_rgb(43_46_112/0.45)] backdrop-blur-sm"
                >
                  <span className={`size-2 shrink-0 rounded-full ${DOT[x.tone]}`} />
                  {x.q}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="mx-auto mt-12 max-w-[640px] text-balance text-center text-[clamp(22px,2vw,28px)] leading-snug tracking-[-0.02em]">
          The problem isn&rsquo;t a lack of data.{" "}
          <span className="text-ink-muted">It&rsquo;s turning that data into decisions about money.</span>
        </p>
      </div>
    </section>
  );
}
