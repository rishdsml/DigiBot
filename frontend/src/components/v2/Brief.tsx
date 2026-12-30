"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * New landing · 10. Morning brief (SITE-COPY.md §10), on Amplemarket's split card ("Run outbound
 * from the AI tools…"): a framed card on a wide gradient band, text left, dark device right.
 * The phone shows the PRD's sample brief (§4) arriving as a message, then an urgent alert.
 */
const ITEMS = [
  { n: 1, title: "Diploma Courses: spend without conversions", sev: "Critical", body: "₹2,400 spent and 96 clicks over the last 2 days, with 0 conversions. Check that conversion tracking is working before changing the ads." },
  { n: 2, title: "Engineering Admissions: rising cost per click", sev: "Warning", body: "Average cost per click rose from ₹18 to ₹31 over 3 days. Review ad group spending and bids before increasing the budget." },
  { n: 3, title: "MBA Admissions: budget running out early", sev: "Opportunity", body: "40% of possible impressions were lost to budget, at ₹290 per conversion, the lowest in the account. Move budget here from a weaker campaign." },
];

export function Brief() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: "[data-phone]", start: "top 70%", once: true }, delay: 0.2 });
        tl.from("[data-bubble]", { autoAlpha: 0, y: 20, scale: 0.97, duration: 0.5, ease: "power3.out", transformOrigin: "0% 100%" })
          .from("[data-brief-item]", { autoAlpha: 0, y: 8, duration: 0.35, stagger: 0.25 }, "+=0.1")
          .from("[data-ticks]", { autoAlpha: 0, duration: 0.2 }, "+=0.1")
          .from("[data-alert]", { autoAlpha: 0, y: -16, duration: 0.5, ease: "back.out(1.6)" }, "+=0.8");
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="brief" aria-labelledby="brief-title" className="relative overflow-hidden py-section">
      {/* wide gradient band behind the card */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-1/2 h-[78%] -translate-y-1/2"
        style={{ background: "radial-gradient(60% 90% at 15% 50%, rgba(211,232,222,0.95), transparent 70%), radial-gradient(60% 90% at 85% 50%, rgba(150,180,232,0.95), transparent 70%), linear-gradient(90deg,#e4eef0,#dbe6f5)" }}
      />
      <div className="relative mx-auto max-w-[1104px] px-6">
        <div className="grid overflow-hidden rounded-[28px] bg-raised p-2 shadow-[0_0_0_1px_rgb(255_255_255/0.8),0_40px_80px_-40px_rgb(43_46_112/0.45)] lg:grid-cols-[1fr_1.05fr]">
          <div className="flex flex-col justify-between gap-10 p-8 sm:p-10">
            <div>
              <p className="text-caption font-medium uppercase tracking-[0.08em] text-ink-muted">Morning brief</p>
              <h2 id="brief-title" className="mt-4 text-balance text-[clamp(28px,2.8vw,40px)] leading-[1.1] tracking-[-0.03em]">
                What needs your attention today, on WhatsApp before you start work
              </h2>
              <p className="mt-5 text-body text-ink-muted">
                You shouldn&rsquo;t have to open a dashboard to find out if your money is safe. Every morning it reviews yesterday&rsquo;s numbers,
                picks the few things that need a decision, and sends them to you as a short message. If something serious happens during the day,
                it tells you straight away.
              </p>
            </div>
            <ul className="flex flex-col gap-3 text-small">
              {[
                ["Delivered at the time you choose", "Your brief arrives before your working day starts."],
                ["Urgent alerts", "When conversions stop, costs jump or ads are stopped."],
                ["Every item opens its evidence", "Straight into the dashboard."],
              ].map(([k, v]) => (
                <li key={k} className="flex gap-3 border-t border-line pt-3">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-gold" />
                  <span>
                    <span className="font-medium">{k}.</span> <span className="text-ink-muted">{v}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* dark device panel */}
          <div className="relative flex min-h-[540px] justify-center overflow-hidden rounded-[22px] bg-[radial-gradient(80%_60%_at_50%_0%,#3a3f8f,#23242e_70%)] px-6 pt-10">
            <div data-phone className="relative w-full max-w-[360px] overflow-hidden rounded-t-[36px] bg-[#ece5dc] shadow-[0_0_0_8px_#15161c,0_40px_80px_-30px_rgb(0_0_0/0.6)]">
              <div className="flex items-center gap-3 bg-[#f5f2ee] px-4 py-3">
                <span className="grid size-9 place-items-center rounded-full bg-indigo text-raised">
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                    <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="text-small font-medium">Morning brief</p>
                  <p className="text-[11px] text-ink-muted">Today, 8:00 am</p>
                </div>
              </div>

              <div className="relative flex flex-col gap-2 p-3 text-[12.5px] leading-snug">
                <div data-bubble className="max-w-[92%] rounded-xl rounded-tl-sm bg-raised p-3 shadow-sm">
                  <p className="font-semibold">Morning brief</p>
                  <p className="text-ink-muted">Northfield Institute · 14 November 2026</p>
                  <p className="mt-2">
                    <b className="font-semibold">Yesterday:</b> ₹15,400 spent · 700 clicks · 44 conversions · ₹350 per conversion
                  </p>
                  <p className="mt-2 font-semibold">3 things need your attention.</p>
                  {ITEMS.map((it) => (
                    <div key={it.n} data-brief-item className="mt-2">
                      <p className="font-semibold">
                        {it.n}. {it.title} <span className="font-normal text-ink-muted">({it.sev})</span>
                      </p>
                      <p className="text-ink/80">{it.body}</p>
                    </div>
                  ))}
                  <p className="mt-2 italic text-ink-muted">Open the dashboard for full evidence.</p>
                  <p data-ticks className="mt-1 text-right text-[10px] text-[#53bdeb]">
                    8:00 ✓✓
                  </p>
                </div>
                {/* urgent alert, arrives later in the day, below the morning message */}
                <div data-alert className="rounded-xl bg-raised/95 p-3 shadow-[0_16px_32px_-14px_rgb(0_0_0/0.4)] backdrop-blur">
                  <p className="flex items-center gap-2 text-[11px] text-ink-muted">
                    <span className="badge bg-[#f6d9d4] !px-1.5 !py-0 text-[10px] text-[#8f2f22]">Alert</span> 2:14 pm
                  </p>
                  <p className="mt-1 font-medium">Conversions have stopped on Diploma Courses while spend continues.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
