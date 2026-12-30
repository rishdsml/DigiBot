"use client";

import "@/components/dash-v3/dash-v3.css";
import "./feature-art.css";
import { type ReactNode, type Ref } from "react";
import { Grow, from, inr, prog, usePlay } from "./play";
import { DigibotArt } from "@/components/dash-v3/Digibot";
import { DIGIBOT_QA } from "./digibot-qa";

/**
 * Small feature-card art for the showcase chapters. Each one is a piece of the dashboard itself,
 * set small: the same markup and classes as the component it comes from (named on each), inside a
 * .dv3 scope so dash-v3.css styles it exactly as on the dashboard. Every label is the dashboard's and
 * every figure is the brother's mock data (lib/mock-dashboard.ts), quoted unchanged.
 *
 * At rest each shows its finished state, still. While its card (the `group`) is hovered or focused it
 * plays a short clip of that piece at work, on a loop: figures count up, rows open, the brief builds,
 * the keywords slide in, Digibot thinks step by step and answers. Movement and growth, no fades.
 * Reduced motion: it stays on the still.
 */

const Scope = ({ children, className = "", innerRef }: { children: ReactNode; className?: string; innerRef?: Ref<HTMLDivElement> }) => (
  <div ref={innerRef} className={`dv3 dv-art ${className}`}>
    {children}
  </div>
);

/* ------------------------------------------------------------------------------------------------ */

/** The money first · KPICards: Total Spend on its glow, then Conversions and CPA. Figures count up. */
export function ArtMoney() {
  const [ref, t] = usePlay(4200);
  const spend = 14320 * prog(t, 0, 1200);
  const conv = Math.round(27 * prog(t, 250, 1100));
  const cpa = 530.37 * prog(t, 450, 1100);
  return (
    <Scope innerRef={ref} className="max-w-[288px]">
      <dl className="dv-spend flex flex-col justify-between gap-3 p-4">
        <div aria-hidden="true" className="dv-glow"><i /><i /><i /><s /><b /></div>
        <dt className="text-[13px] font-semibold leading-5 text-ink">Total Spend</dt>
        <div>
          <dd className="dv-fig-lead text-[34px] tabular-nums">{inr(Math.round(spend))}</dd>
          <dd className="mt-1 text-[12px] font-medium leading-4 text-ink/70">Period total</dd>
        </div>
      </dl>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {[
          ["Conversions", String(conv), "Period total"],
          ["CPA", inr(cpa, 2), "Cost per acquisition"],
        ].map(([k, v, s]) => (
          <dl key={k} className="dv-surface flex min-w-0 flex-col p-3">
            <dt className="dv-k !text-[12px] !leading-4">{k}</dt>
            <dd className="dv-fig mt-2 text-[18px]">{v}</dd>
            <dd className="dv-d mt-0.5 truncate !text-[11px] !leading-4">{s}</dd>
          </dl>
        ))}
      </div>
    </Scope>
  );
}

/** Good or bad · AISummary: the insights sorted into What's working and Needs attention; each opens in turn, as a click opens it. */
export function ArtVerdict() {
  const [ref, t] = usePlay(6400);
  const open = t === null ? -1 : t >= 400 && t < 2900 ? 0 : t >= 3300 && t < 5900 ? 1 : -1;
  const groups = [
    {
      title: "What's working",
      tone: "dv-t-positive",
      label: "Winning Campaign",
      s1: "Diwali Sale Campaign generated the highest conversion volume with 16 conversions.",
      s2: "It spent ₹8,190.00, with a CPA of ₹511.87 and CPC of ₹36.73.",
    },
    {
      title: "Needs attention",
      tone: "dv-t-accent",
      label: "Underperforming Campaign",
      s1: "Festive Offers Campaign generated the lowest conversion volume, with 11 conversions despite spending ₹6,130.00.",
      s2: "Its CPA is 5.1% higher than the campaign average, while its CPC is 0.3% higher.",
    },
  ];
  return (
    <Scope innerRef={ref} className="flex h-[252px] max-w-[300px] items-center">
      <section className="dv-surface w-full overflow-hidden">
        <header className="px-4 pb-2 pt-3">
          <h4 className="text-[14px] font-semibold leading-5 tracking-[-0.02em]">AI Insights</h4>
        </header>
        {groups.map((g, i) => (
          <div key={g.title} className="dv-rule border-t">
            <p className="flex items-baseline justify-between px-4 pt-2">
              <span className={`text-[11px] font-semibold leading-4 ${g.tone}`}>{g.title}</span>
              <span className="dv-d !text-[11px] !leading-4">1 insight</span>
            </p>
            <div data-open={open === i} className="dv-row grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 px-4 pb-2.5 pt-1">
              <span className="min-w-0">
                <span className="block text-[12px] font-semibold leading-4 text-ink">{g.label}</span>
                <span className={`mt-0.5 block text-[11px] leading-4 dv-t-2 ${open === i ? "" : "dv-clamp"}`}>{g.s1}</span>
                <Grow open={open === i}>
                  <span className="block text-[11px] leading-4 dv-t-2">{g.s2}</span>
                </Grow>
              </span>
              <svg viewBox="0 0 16 16" className="dv-chev mt-0.5 size-3.5 dv-t-2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m4 6 4 4 4-4" />
              </svg>
            </div>
          </div>
        ))}
      </section>
    </Scope>
  );
}

/** Morning brief · MorningBrief's WhatsApp preview: the message arrives, then builds section by section. */
export function ArtBrief() {
  const [ref, t] = usePlay(7000);
  const rise = prog(t, 200, 600);
  return (
    <Scope innerRef={ref} className="max-w-[288px]">
      <figure className="dv-surface flex flex-col overflow-hidden">
        <div className="dv-rule flex items-center gap-2 border-b bg-raised px-3 py-2">
          <span aria-hidden="true" className="dv-mark grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-semibold">D</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-semibold leading-4">DigitalMantra</span>
            <span className="dv-d block !text-[11px] !leading-4">WhatsApp</span>
          </span>
        </div>
        {/* the chat keeps its newest line at the bottom, like WhatsApp */}
        <div className="dv-chat flex h-[180px] flex-col justify-end overflow-hidden px-3 pb-3 pt-3 [mask-image:linear-gradient(to_bottom,transparent,black_28px)]">
          <div className="dv-bubble max-w-[96%] self-start !px-3 !pb-1.5 !pt-2.5" style={{ transform: `translateY(${(1 - rise) * 120}%)` }}>
            <p className="text-[12px] font-semibold leading-4">Good morning. Here is today&apos;s brief for ShopKart.</p>
            <Grow open={from(t, 1100)}>
              <p className="dv-k pt-2 !text-[11px] !leading-4">Yesterday, 13 Dec</p>
              <p className="text-[12px] leading-4">₹2,130 spent · 4 conversions · ₹532.50 per conversion</p>
            </Grow>
            <Grow open={from(t, 2200)}>
              <p className="dv-k pt-2 !text-[11px] !leading-4">2 things need your attention</p>
              <ol className="mt-0.5 grid gap-1">
                <li className="flex gap-1.5 text-[12px] leading-4"><span className="dv-t-accent tabular-nums">1.</span><span>Festive Offers Campaign has the highest CPA in the account at ₹557.27, 5.1% above the account average.</span></li>
                <li className="flex gap-1.5 text-[12px] leading-4"><span className="dv-t-accent tabular-nums">2.</span><span>₹1,840.00 spent across 3 keywords, generating 241 clicks but zero recorded conversions.</span></li>
              </ol>
            </Grow>
            <Grow open={from(t, 3500)}>
              <p className="dv-k pt-2 !text-[11px] !leading-4">What&apos;s working</p>
              <p className="text-[12px] leading-4">Diwali Special Discount — Book Now generated the highest conversion volume among ads, with 10 conversions during the selected period.</p>
            </Grow>
            <Grow open={from(t, 4600)}>
              <p className="dv-rule mt-2 border-t pt-1.5 text-[12px] font-medium dv-t-primary">Open the dashboard</p>
              <p className="mt-0.5 flex items-center justify-end gap-1 text-[10px] leading-3 dv-t-2">
                <span className="tabular-nums">8:00 am</span>
                <span aria-hidden="true" className="dv-ticks">✓✓</span>
              </p>
            </Grow>
          </div>
        </div>
      </figure>
    </Scope>
  );
}

/** Spend that isn't paying back · AvoidableSpend: the money counts up, the share fills, then "See the keywords" opens the three keywords. */
export function ArtWaste() {
  const [ref, t] = usePlay(6800);
  const spend = 1840 * prog(t, 0, 1000);
  const bar = prog(t, 200, 1000);
  const pressed = t !== null && t >= 1500 && t < 1700;
  const slide = t === null ? 0 : prog(t, 1750, 600) - prog(t, 5600, 600);
  const kws: [string, string, string, string][] = [
    ["festive discount offer", "Broad", "₹820", "108"],
    ["diwali sale near me", "Phrase", "₹630", "83"],
    ["best festive deals", "Broad", "₹390", "50"],
  ];
  return (
    <Scope innerRef={ref} className="max-w-[300px]">
      <div className="dv-surface overflow-hidden">
        <div className="flex w-[200%]" style={{ transform: `translateX(${-slide * 50}%)` }}>
          {/* the summary */}
          <article className="w-1/2 shrink-0 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-[13px] font-semibold leading-5">Spend without conversions</h4>
              <span className="badge badge-attention !px-1.5 !py-0.5 !text-[10px] !leading-4">Needs attention</span>
            </div>
            <p className="mt-2 flex items-baseline gap-2">
              <span className="dv-fig-lead text-[28px] tabular-nums">{inr(Math.round(spend))}</span>
              <span className="dv-d !text-[11px]">this period</span>
            </p>
            <div className="mt-2 flex items-baseline justify-between gap-4">
              <span className="dv-k !text-[11px] !leading-4">Share of account spend</span>
              <span className="dv-fig text-[12px]">12.8%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--dv-subtle)]">
              <span className="block h-full origin-left rounded-full bg-[var(--dv-accent)]" style={{ width: "12.8%", transform: `scaleX(${bar})` }} />
            </div>
            <div className="mt-3 flex flex-col items-start gap-3">
              <dl className="grid w-full grid-cols-3 gap-2">
                {[
                  ["Keywords", "3"],
                  ["Clicks", "241"],
                  ["Conv.", "0"],
                ].map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="dv-d !text-[11px] !leading-4">{k}</dt>
                    <dd className="dv-fig mt-0.5 text-[15px]">{v}</dd>
                  </div>
                ))}
              </dl>
              <span className={`dv-btn-tonal flex h-8 shrink-0 items-center rounded-[10px] px-2.5 text-[11px] font-medium transition-transform duration-150 ${pressed ? "scale-95" : ""}`}>
                See the keywords
              </span>
            </div>
          </article>
          {/* the keywords, from the recommendation's own detail */}
          <div className="w-1/2 shrink-0 p-4">
            <h4 className="text-[13px] font-semibold leading-5">Zero-conversion spend</h4>
            <p className="dv-d !text-[11px] !leading-4">3 keywords each generated at least 30 clicks but recorded zero conversions.</p>
            <div className="dv-rule mt-2 grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-3 border-b pb-1 text-[10px] leading-4 dv-t-2">
              <span>Keyword</span>
              <span className="text-right">Spend</span>
              <span className="text-right">Clicks</span>
            </div>
            {kws.map(([k, m, s, c], i) => (
              <div
                key={k}
                className="dv-rule grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 border-b py-1.5 last:border-0"
                style={{ transform: `translateX(${(1 - prog(t, 2100 + i * 160, 500)) * 24}px)` }}
              >
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-medium leading-4">{k}</span>
                  <span className="block text-[10px] leading-3 dv-t-2">{m}</span>
                </span>
                <span className="dv-fig text-right text-[12px]">{s}</span>
                <span className="dv-fig text-right text-[12px]">{c}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Scope>
  );
}

/* ------------------------------------------------------------------------------------------------ */

/** Digibot's thinking steps, as its chat runs them for every question (Digibot.tsx) */
const THINKING = ["Analysing your question", "Adding context: ShopKart, last 7 days", "Checking the live data connection"];
/** one conversation: the brief's two sample questions, answered from the mock data (digibot-qa.ts) */
const CONVO = DIGIBOT_QA.map(([q, a], i) => ({ q, a, cta: i === DIGIBOT_QA.length - 1 }));
const TURN = 5400; // ms per question
const TYPE = 900; // typing the question
const STEP = 700; // each thinking step

/** Ask · Digibot's chat: the question is typed and sent, Digibot works through its steps out loud, then answers; three turns. */
export function ArtAsk() {
  const [ref, t] = usePlay(TURN * CONVO.length + 1800);
  const typing = t === null ? null : CONVO.map((_, i) => ({ i, local: t - i * TURN })).find((x) => x.local >= 0 && x.local < TYPE);
  return (
    <Scope innerRef={ref} className="max-w-[560px]">
      <div className="dv-surface flex flex-col overflow-hidden">
        <div className="dv-rule flex items-center gap-2 border-b px-4 py-1.5">
          <DigibotArt className="size-6 shrink-0" />
          <span className="text-[13px] font-semibold leading-5">Digibot</span>
        </div>
        {/* the log keeps the newest message at the bottom; sized so the card matches the other feature cards */}
        <div className="flex h-[150px] flex-col justify-end overflow-hidden px-4 pb-2.5 [mask-image:linear-gradient(to_bottom,transparent,black_32px)]">
          {CONVO.map((c, i) => {
            const local = t === null ? Infinity : t - i * TURN;
            const asked = local >= TYPE + 100;
            const thinkFrom = TYPE + 250;
            const answered = local >= thinkFrom + STEP * THINKING.length + 200;
            const done = Math.floor((local - thinkFrom) / STEP); // steps finished so far
            return (
              <div key={c.q}>
                <Grow open={asked}>
                  <div className="pt-3">
                    <div className="ml-auto w-fit max-w-[300px] rounded-[16px] rounded-br-[4px] bg-indigo px-3.5 py-2 text-[13px] leading-5 text-raised">{c.q}</div>
                  </div>
                </Grow>
                {/* thinking: each step shows as it runs, ticked when done */}
                <Grow open={asked && !answered}>
                  <div className="flex items-start gap-2 pt-3">
                    <DigibotArt className="size-7 shrink-0" />
                    <ol className="grid pt-1" aria-label="Digibot is thinking">
                      {THINKING.map((s, j) => (
                        <li key={s}>
                          <Grow open={j <= done}>
                            <span className="flex items-center gap-2 py-0.5 text-[12px] leading-5">
                              {j < done ? (
                                <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 dv-t-primary" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="m3.5 8.5 3 3 6-7" />
                                </svg>
                              ) : (
                                <span className="dv-spin shrink-0" aria-hidden="true" />
                              )}
                              <span className={j < done ? "dv-t-2" : "dv-status font-medium"}>{s}</span>
                            </span>
                          </Grow>
                        </li>
                      ))}
                    </ol>
                  </div>
                </Grow>
                <Grow open={answered}>
                  <div className="flex items-end gap-2 pt-3">
                    <DigibotArt className="size-7 shrink-0" />
                    <div className="max-w-[360px] rounded-[16px] rounded-bl-[4px] bg-[rgb(243_229_174/0.22)] px-3.5 py-2.5 shadow-[inset_0_0_0_1px_rgb(208_174_62/0.14)]">
                      <p className="text-[13px] leading-5">{c.a}</p>
                      {c.cta && <span className="dv-btn-tonal mt-2 inline-flex h-8 items-center rounded-[10px] px-3 text-[12px] font-medium">See recommendations</span>}
                    </div>
                  </div>
                </Grow>
              </div>
            );
          })}
        </div>
        {/* the composer: each question is typed here, then sent */}
        <div className="dv-rule flex items-center gap-2 border-t p-2.5">
          <span className="dv-control flex h-9 min-w-0 flex-1 items-center !rounded-[14px] px-3.5 text-[13px]">
            {typing ? (
              <span className="truncate">
                {CONVO[typing.i].q.slice(0, Math.ceil((typing.local / TYPE) * CONVO[typing.i].q.length))}
                <span className="ml-px inline-block h-4 w-px translate-y-0.5 bg-ink" />
              </span>
            ) : (
              <span className="dv-t-2">Ask Digibot a question</span>
            )}
          </span>
          <span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-indigo text-raised shadow-btn">
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
            </svg>
          </span>
        </div>
      </div>
    </Scope>
  );
}
