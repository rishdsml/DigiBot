"use client";

import "@/components/dash-v3/dash-v3.css";
import "./feature-art.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DigibotArt } from "@/components/dash-v3/Digibot";
import { Grow, from, prog, usePlay } from "./play";

/**
 * How it works · 02 It learns your business: Digibot building context about the business.
 * It gathers the campaigns, then the ads, then the goal (sales: orders and purchases),
 * each row ticked as it lands, while a bar fills under them (Landing changes brief, 29 Dec 2026).
 *
 * Drawn at the step frame's size at 1440 (496 x 340) and scaled to whatever width the slot has, so it
 * reads the same on a phone. Plays while on screen and loops; movement only (rows grow in and slide,
 * counts run up), no fades. At rest and under reduced motion it shows the finished picture.
 */

const W = 496;
const H = 340;
const LOOP = 7600;

type Row = { label: string; at: number; value: (t: number | null) => ReactNode; sub?: string; icon: ReactNode };

const count = (t: number | null, at: number, n: number) => Math.round(n * prog(t, at + 150, 700));

const ROWS: Row[] = [
  {
    label: "Campaigns",
    at: 600,
    value: (t) => <span className="tabular-nums">{count(t, 600, 3)}</span>,
    // a megaphone: a campaign
    icon: (
      <>
        <path d="M2.5 6.5v3a1 1 0 0 0 1 1H5l5 3v-11l-5 3H3.5a1 1 0 0 0-1 1Z" />
        <path d="M12.5 6a2.5 2.5 0 0 1 0 4" />
      </>
    ),
  },
  {
    label: "Ads",
    at: 1800,
    value: (t) => <span className="tabular-nums">{count(t, 1800, 5)}</span>,
    icon: (
      <>
        {/* the "Ad" badge search ads carry */}
        <rect x="1.5" y="3.5" width="13" height="9" rx="2" />
        <path d="M4.25 10.25 5.75 5.75l1.5 4.5M4.75 8.75h2" />
        <path d="M11.75 5.75v4.5" />
        <circle cx="10.4" cy="9" r="1.25" />
      </>
    ),
  },
  {
    label: "Goal",
    at: 3000,
    value: () => "Sales",
    sub: "Orders and purchases",
    icon: (
      <>
        {/* a shopping bag: the sales goal */}
        <path d="M3.5 5.5h9l-.7 7.1a1 1 0 0 1-1 .9H5.2a1 1 0 0 1-1-.9Z" />
        <path d="M6 7.5v-3a2 2 0 0 1 4 0v3" />
      </>
    ),
  },
];
const READY = 4300; // every row in: the context is built

/** the drawing's scale for the slot's width */
function useFit() {
  const box = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setS(e.contentRect.width / W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [box, s] as const;
}

export function LearnsContext() {
  const [ref, t] = usePlay(LOOP, "view");
  const [box, s] = useFit();
  const ready = from(t, READY);
  const fill = t === null ? 1 : Math.min(1, Math.max(0, (t - 300) / (READY - 300))); // steady, so it tracks the rows

  return (
    <div ref={box} className="relative aspect-[496/340] overflow-hidden rounded-[18px] bg-surface shadow-[0_0_0_1px_rgb(35_36_46/0.06)]">
      {/* the brand's soft indigo and butter light, as on the other step frames' grounds */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(70%_90%_at_100%_0%,rgba(185,207,240,0.7),transparent_65%),radial-gradient(60%_80%_at_0%_100%,rgba(243,229,174,0.55),transparent_65%)]"
      />
      <div ref={ref} className="dv3 dv-art absolute left-0 top-0 origin-top-left" style={{ width: W, height: H, transform: `scale(${s})` }}>
        {/* top-anchored, so the card grows downwards as rows land (the finished card sits centred) */}
        <div className="flex size-full items-start justify-center px-12 pt-[34px]">
          <section className="dv-surface w-full overflow-hidden bg-raised">
            {/* Digibot, at work */}
            <header className="dv-rule flex items-center gap-3 border-b px-5 py-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[linear-gradient(180deg,#eef3fb_0%,#d6e3f6_50%,#b9cff0_100%)] shadow-[0_0_0_1px_rgb(55_59_139/0.14)]">
                <DigibotArt className={`size-7 ${ready && t !== null ? "dv-bot-cheer" : ""}`} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold leading-5">Digibot</p>
                <p className="flex h-5 items-center gap-2 text-[12px] leading-5 dv-t-2">
                  {ready ? (
                    <>
                      <Tick />
                      Context ready
                    </>
                  ) : (
                    <>
                      <span className="dv-dots scale-75" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className="dv-status font-medium">Learning your business</span>
                    </>
                  )}
                </p>
              </div>
            </header>

            {/* what it has gathered so far */}
            <ul className="px-5 pb-1 pt-1">
              {ROWS.map((r) => {
                const inAt = from(t, r.at);
                const slide = (1 - prog(t, r.at, 600)) * 24;
                const done = from(t, r.at + 1000);
                return (
                  <li key={r.label}>
                    <Grow open={inAt}>
                      <div className="dv-rule flex items-center gap-3 border-b py-2 last:border-0" style={{ transform: `translateX(${slide}px)` }}>
                        <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[var(--dv-primary-tint)] dv-t-primary">
                          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            {r.icon}
                          </svg>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="dv-k block !text-[12px] !leading-4">{r.label}</span>
                          <span className="block text-[15px] font-semibold leading-5 text-ink">{r.value(t)}</span>
                          {r.sub && <span className="block text-[12px] leading-4 dv-t-2">{r.sub}</span>}
                        </span>
                        <span className="grid size-5 shrink-0 place-items-center">{done ? <Tick /> : <span className="dv-spin" aria-hidden="true" />}</span>
                      </div>
                    </Grow>
                  </li>
                );
              })}
            </ul>

            {/* how much of the picture is built */}
            <div className="px-5 pb-4 pt-2">
              <div className="h-1.5 overflow-hidden rounded-full bg-[var(--dv-subtle)]">
                <span className="block h-full origin-left rounded-full bg-indigo" style={{ transform: `scaleX(${fill})` }} />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Tick() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0 dv-t-positive" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}
