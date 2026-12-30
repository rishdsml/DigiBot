"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * New landing · Wasted spend analysis (team request 02). How it finds inefficient spend at
 * campaign, ad group and keyword level, with one evidence-based example on the PRD's sample
 * account. The estimate is derived from PRD figures only (Campaign C: ₹16,000 for 30
 * conversions; account average ₹350 → 30 × ₹350 = ₹10,500, leaving up to ₹5,500) and is
 * labelled "potentially avoidable spend", never savings.
 * Scroll-linked (scrubbed): the spend bars fill, Campaign C's bar splits into the part in line
 * with the account average and the part above it, then the evidence card builds.
 */
const ROWS = [
  { name: "Campaign A", spend: 60000, label: "₹60,000", per: "₹353" },
  { name: "Campaign B", spend: 29000, label: "₹29,000", per: "₹290" },
  { name: "Campaign C", spend: 16000, label: "₹16,000", per: "₹533", fair: 10500 },
];
const MAX = 60000;

const LEVELS = [
  { lvl: "Campaign", look: "Spend rising faster than results, and campaigns paying well above the account average for each result." },
  { lvl: "Ad group", look: "Clicks getting expensive, and budget pooling in groups that rarely convert." },
  { lvl: "Keyword", look: "Search terms that take spend but bring low-value traffic or no conversions, where the data allows." },
];

const EVIDENCE: [string, string][] = [
  ["Date range", "Last 7 days"],
  ["Spend involved", "₹16,000 for 30 conversions"],
  ["Cost per conversion", "₹533, against an account average of ₹350"],
  ["Possible cause", "Clicks from broad searches that rarely turn into enquiries"],
  ["Recommended next step", "Review its search terms and pause the ones taking spend without results"],
];

export function WastedSpend() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-ws-head] > *", { autoAlpha: 0, y: 20, duration: 0.7, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 75%", once: true } });
        const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: "[data-ws-stage]", start: "top 85%", end: "top 15%", scrub: 0.6 } });
        tl.from("[data-ws-bar]", { scaleX: 0, transformOrigin: "left center", stagger: 0.08, duration: 0.3 }, 0)
          .from("[data-ws-over]", { scaleX: 0, transformOrigin: "left center", duration: 0.2 }, 0.4)
          .from("[data-ws-tag]", { autoAlpha: 0, y: 6, duration: 0.1 }, 0.55)
          .to("[data-ws-row]:not([data-ws-row='Campaign C'])", { opacity: 0.4, duration: 0.15 }, 0.5)
          .from("[data-ws-card]", { autoAlpha: 0, x: 30, duration: 0.25 }, 0.45)
          .from("[data-ws-ev]", { autoAlpha: 0, y: 8, stagger: 0.05, duration: 0.12 }, 0.6)
          .from("[data-ws-est]", { autoAlpha: 0, scale: 0.96, duration: 0.15 }, 0.88);
        gsap.from("[data-ws-level]", { autoAlpha: 0, y: 18, duration: 0.6, ease: "power3.out", stagger: 0.1, scrollTrigger: { trigger: "[data-ws-levels]", start: "top 85%", once: true } });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="wasted-spend" aria-labelledby="ws-title" className="scroll-mt-24 overflow-x-clip border-t border-line bg-bg py-section">
      <div className="mx-auto max-w-[1104px] px-6">
        <div data-ws-head className="max-w-[680px]">
          <p className="text-caption font-medium uppercase tracking-[0.08em] text-ink-muted">Wasted spend analysis</p>
          <h2 id="ws-title" className="mt-4 text-balance text-h2">
            Find the spend that isn&rsquo;t working, and see the proof.
          </h2>
          <p className="mt-5 max-w-[580px] text-body text-ink-muted">
            It looks for inefficient spending at campaign, ad group and keyword level: unusual changes, low-value traffic and anything that needs a
            closer look. Every finding comes with the date range, the money involved, a likely cause and one next step.
          </p>
        </div>

        <div data-ws-stage className="mt-12 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
          {/* spend by campaign */}
          <div className="flex min-w-0 flex-col rounded-[24px] bg-surface p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <p className="text-small font-medium">Spend by campaign</p>
              <span className="text-caption text-ink-muted">Northfield Institute · sample data</span>
            </div>
            <div className="my-auto flex flex-col gap-9 py-8">
              {ROWS.map((r) => (
                <div key={r.name} data-ws-row={r.name}>
                  <div className="flex items-baseline justify-between text-small">
                    <span className="font-medium">{r.name}</span>
                    <span className="tabular-nums text-ink-muted">
                      {r.label} · <span className={r.fair ? "font-medium text-[#8f2f22]" : ""}>{r.per}</span> per conversion
                    </span>
                  </div>
                  <div className="relative mt-2.5 h-3 rounded-full bg-raised">
                    {r.fair ? (
                      <span data-ws-bar className="absolute inset-y-0 left-0 flex overflow-hidden rounded-full" style={{ width: `${(r.spend / MAX) * 100}%` }}>
                        <span className="h-full bg-indigo" style={{ width: `${(r.fair / r.spend) * 100}%` }} />
                        <span
                          data-ws-over
                          className="h-full flex-1 bg-[repeating-linear-gradient(135deg,#c2412d_0_4px,#e8a597_4px_8px)]"
                        />
                      </span>
                    ) : (
                      <span data-ws-bar className="absolute inset-y-0 left-0 rounded-full bg-indigo" style={{ width: `${(r.spend / MAX) * 100}%` }} />
                    )}
                  </div>
                  {r.fair && (
                    <p data-ws-tag className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-ink-muted">
                      <span className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-indigo" /> ₹10,500 in line with the account average
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-[#c2412d]" /> Up to ₹5,500 above it
                      </span>
                    </p>
                  )}
                </div>
              ))}
            </div>
            <p className="border-t border-line pt-4 text-caption text-ink-muted">Account average: ₹350 per conversion · last 7 days</p>
          </div>

          {/* the evidence */}
          <article data-ws-card className="flex min-w-0 flex-col rounded-[24px] bg-raised p-6 shadow-[0_0_0_1px_var(--color-line),0_30px_60px_-40px_rgb(43_46_112/0.5)] sm:p-8">
            <div className="flex items-center gap-2">
              <span className="badge bg-[#f6d9d4] text-[#8f2f22]">Needs investigation</span>
              <span className="text-caption text-ink-muted">Campaign C</span>
            </div>
            <h3 className="mt-4 text-h3">Paying 52% more for each result than the rest of the account.</h3>
            <dl className="mt-6 flex flex-col">
              {EVIDENCE.map(([k, v]) => (
                <div key={k} data-ws-ev className="grid grid-cols-[104px_1fr] gap-4 border-t sm:grid-cols-[150px_1fr] border-line py-3 text-small">
                  <dt className="text-ink-muted">{k}</dt>
                  <dd className={k === "Recommended next step" ? "font-medium text-indigo-deep" : ""}>{v}</dd>
                </div>
              ))}
            </dl>
            <div data-ws-est className="mt-auto rounded-2xl bg-butter/50 p-5">
              <p className="text-caption text-gold-text">Potentially avoidable spend</p>
              <p className="num-light mt-1 text-[32px] leading-none">Up to ₹5,500</p>
              <p className="mt-2 text-caption text-ink-muted">
                An estimate, if Campaign C converted at the account average. Review it before treating it as a saving.
              </p>
            </div>
          </article>
        </div>

        {/* where it looks */}
        <div data-ws-levels className="mt-4 grid gap-4 md:grid-cols-3">
          {LEVELS.map((l, i) => (
            <div key={l.lvl} data-ws-level className="rounded-[20px] bg-surface/70 p-6">
              <p className="flex items-center gap-3">
                <span className="grid size-7 place-items-center rounded-full bg-raised text-caption font-medium tabular-nums text-indigo">{i + 1}</span>
                <span className="text-[19px] font-medium tracking-[-0.01em]">{l.lvl} level</span>
              </p>
              <p className="mt-3 text-small text-ink-muted">{l.look}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
