"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * New landing · Live demo (team request 01). A guided product tour on the PRD's sample account,
 * clearly labelled as sample data: campaign health, trends, alerts, recommendations and the
 * conversational assistant. Tabs advance on their own while the section is visible (with a
 * progress bar on the active tab) and stop for good once the visitor picks a tab.
 */
const WALKTHROUGH_URL = "https://digitalmantra.in/contact-us/";

const TABS = ["Campaign health", "Trends", "Alerts", "Recommendations", "Ask"] as const;
type Tab = (typeof TABS)[number];
const DWELL = 6; // seconds per tab while auto-playing

const CAMPAIGNS: [string, string, number, string, "stable" | "watch" | "attention", string][] = [
  ["Campaign A", "₹60,000", 170, "₹353", "watch", "Cost per click rising"],
  ["Campaign B", "₹29,000", 100, "₹290", "stable", "Most efficient"],
  ["Campaign C", "₹16,000", 30, "₹533", "attention", "Least efficient"],
];
const HEALTH = { stable: ["badge-stable", "Healthy"], watch: ["badge-watch", "Watch"], attention: ["badge-attention", "Needs attention"] } as const;

function Health() {
  return (
    <div className="p-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Ad spend", "₹1,05,000"],
          ["Conversions", "300"],
          ["Cost per conversion", "₹350"],
          ["Return on ad spend", "4x"],
        ].map(([k, v]) => (
          <div key={k} data-demo-in className="rounded-xl bg-surface/60 p-4">
            <p className="text-caption text-ink-muted">{k}</p>
            <p className="num-light mt-1.5 text-[24px] leading-none">{v}</p>
          </div>
        ))}
      </div>
      <div className="mt-5">
        <div className="grid grid-cols-[1fr_1fr_0.6fr_0.8fr_1.3fr] gap-2 border-b border-line pb-2 sm:grid-cols-[1.2fr_1fr_0.8fr_0.8fr_1.4fr] sm:gap-3 text-caption text-ink-muted">
          <span>Campaign</span>
          <span>Spend</span>
          <span>Conv.</span>
          <span>Per conv.</span>
          <span>Health</span>
        </div>
        {CAMPAIGNS.map(([n, s, c, p, h, note]) => (
          <div key={n} data-demo-in className="grid grid-cols-[1fr_1fr_0.6fr_0.8fr_1.3fr] items-center gap-2 border-b border-line py-3 text-caption sm:grid-cols-[1.2fr_1fr_0.8fr_0.8fr_1.4fr] sm:gap-3 sm:text-small">
            <span className="font-medium">{n}</span>
            <span className="tabular-nums">{s}</span>
            <span className="tabular-nums">{c}</span>
            <span className="tabular-nums">{p}</span>
            <span className="flex flex-wrap items-center gap-2">
              <span className={`badge ${HEALTH[h][0]} !px-1.5 !py-0 text-[10px] sm:text-[11px]`}>{h === "attention" ? <><span className="sm:hidden">Attention</span><span className="hidden sm:inline">{HEALTH[h][1]}</span></> : HEALTH[h][1]}</span>
              <span className="hidden text-caption text-ink-muted sm:inline">{note}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Trends() {
  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center gap-4 text-caption">
        <span className="text-small font-medium">Cost per click · Campaign A</span>
        <span className="flex items-center gap-1.5 text-ink-muted">
          <span className="h-0.5 w-4 rounded bg-indigo" /> This week
        </span>
        <span className="flex items-center gap-1.5 text-ink-muted">
          <span className="h-0.5 w-4 rounded bg-ink/25" /> Previous week
        </span>
        <span className="ml-auto text-ink-muted">Daily · illustrative shape</span>
      </div>
      <svg viewBox="0 0 600 220" className="mt-4 w-full" fill="none">
        {[40, 100, 160].map((y) => (
          <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="rgb(35 36 46 / 0.06)" />
        ))}
        <path d="M10,150 L105,154 L200,150 L295,152 L390,148 L485,150 L590,151" stroke="rgb(35 36 46 / 0.25)" strokeWidth="2" strokeDasharray="5 5" />
        <path data-demo-line d="M10,152 L105,158 L200,152 L295,152 L390,118 L485,82 L590,52" pathLength={1} stroke="#373b8b" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
        <rect x="300" y="20" width="300" height="170" rx="8" fill="rgb(208 174 62 / 0.1)" />
        <circle cx="590" cy="52" r="6" fill="#d0ae3e" stroke="#fdfdfe" strokeWidth="2.5" />
      </svg>
      <div data-demo-in className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-butter/50 px-4 py-3 text-small">
        <span className="badge badge-attention">Real change</span>
        Cost per click went from ₹18 to ₹31 in 3 days, well outside its usual range.
      </div>
    </div>
  );
}

function Alerts() {
  const rows = [
    ["Today, 6:00 am", "Campaign A", "Cost per click up 72% in 3 days", "badge-attention", "Warning"],
    ["Today, 6:00 am", "Campaign B", "Budget runs out by midday", "badge-stable", "Opportunity"],
    ["Yesterday", "Campaign C", "₹533 per conversion, 52% above average", "bg-[#f6d9d4] text-[#8f2f22]", "Critical"],
  ];
  return (
    <div className="p-6">
      <p className="text-small font-medium">
        Alert summary <span className="ml-1 text-caption font-normal text-ink-muted">3 that need a decision · day-to-day noise left out</span>
      </p>
      <ul className="mt-4 flex flex-col gap-2">
        {rows.map(([when, where, what, cls, sev]) => (
          <li key={where} data-demo-in className="flex flex-wrap items-center gap-3 rounded-xl bg-raised px-4 py-3 shadow-[0_0_0_1px_var(--color-line)]">
            <span className={`badge ${cls}`}>{sev}</span>
            <span className="text-small font-medium">{where}</span>
            <span className="text-small text-ink-muted">{what}</span>
            <span className="ml-auto text-caption text-ink-muted">{when}</span>
          </li>
        ))}
      </ul>
      <p data-demo-in className="mt-4 flex items-center gap-2 text-caption text-ink-muted">
        <span className="grid size-5 place-items-center rounded-full bg-[#25d366] text-[10px] text-raised">✓</span>
        The same summary arrives on WhatsApp each morning.
      </p>
    </div>
  );
}

function Recs() {
  const recs = [
    ["Warning", "badge-attention", "Campaign A", "Each click is getting significantly more expensive.", "Review ad group spending and bids before increasing the budget.", "₹18 → ₹31 cost per click · +72% in 3 days"],
    ["Opportunity", "badge-stable", "Campaign B", "The most efficient campaign stops showing by midday.", "Move budget here from a weaker campaign.", "₹290 per conversion · lowest in the account"],
    ["Critical", "bg-[#f6d9d4] text-[#8f2f22]", "Campaign C", "Paying ₹533 per conversion, 52% above the account average.", "Review its search terms before adding any budget.", "₹16,000 spent · 30 conversions"],
  ];
  return (
    <div className="grid gap-3 p-6 md:grid-cols-3">
      {recs.map(([sev, cls, where, problem, action, evidence]) => (
        <article key={where} data-demo-in className="flex flex-col rounded-xl bg-raised p-4 shadow-[0_0_0_1px_var(--color-line)]">
          <span className="flex items-center gap-2">
            <span className={`badge ${cls}`}>{sev}</span>
            <span className="text-caption text-ink-muted">{where}</span>
          </span>
          <p className="mt-3 text-small font-medium">{problem}</p>
          <p className="mt-1 text-caption text-indigo-deep">{action}</p>
          <p className="mt-auto pt-4 text-[11px] text-ink-muted">
            <span className="font-medium text-ink">Evidence · </span>
            {evidence}
          </p>
        </article>
      ))}
    </div>
  );
}

function Ask() {
  return (
    <div className="flex flex-col gap-3 p-6">
      <p data-demo-in className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-indigo px-4 py-2.5 text-small text-raised">
        How did my campaigns do last week?
      </p>
      <div data-demo-in className="max-w-[88%] rounded-2xl rounded-bl-md bg-surface/70 px-4 py-3 text-small">
        <span className="badge badge-watch mb-2 !py-0 text-[10px]">Reporting Agent</span>
        <p>
          You spent <b className="font-medium">₹1,05,000</b> and received <b className="font-medium">300 conversions</b>, at ₹350 each. Campaign B was the most
          efficient at ₹290 per conversion. Campaign C was the least efficient at ₹533.
        </p>
      </div>
      <p data-demo-in className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-indigo px-4 py-2.5 text-small text-raised">
        Why did my cost per click go up in Campaign A?
      </p>
      <div data-demo-in className="max-w-[88%] rounded-2xl rounded-bl-md bg-surface/70 px-4 py-3 text-small">
        <span className="badge badge-attention mb-2 !py-0 text-[10px]">Diagnosis Agent</span>
        <p>One ad group drove most of the rise: its cost per click went from ₹19 to ₹46, led by a keyword taking most of the spend at the highest price.</p>
      </div>
    </div>
  );
}

const PANELS: Record<Tab, () => React.ReactNode> = { "Campaign health": Health, Trends, Alerts, Recommendations: Recs, Ask };

export function Demo() {
  const root = useRef<HTMLElement>(null);
  const [tab, setTab] = useState<Tab>("Campaign health");
  const [auto, setAuto] = useState(true);
  const [visible, setVisible] = useState(false);

  useGSAP(
    () => {
      const st = ScrollTrigger.create({ trigger: root.current, start: "top 70%", end: "bottom 30%", onToggle: (s) => setVisible(s.isActive) });
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-demo-head] > *, [data-demo-frame]", { autoAlpha: 0, y: 24, duration: 0.7, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 75%", once: true } });
      });
      return () => {
        st.kill();
        mm.revert();
      };
    },
    { scope: root },
  );

  // auto-advance while visible, until the visitor chooses a tab
  useEffect(() => {
    if (!auto || !visible || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => setTab((t) => TABS[(TABS.indexOf(t) + 1) % TABS.length]), DWELL * 1000);
    return () => window.clearTimeout(id);
  }, [tab, auto, visible]);

  // each panel's contents arrive in sequence
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-demo-panel] [data-demo-in]", { autoAlpha: 0, y: 10, duration: 0.45, ease: "power3.out", stagger: 0.07 });
      gsap.fromTo("[data-demo-panel] [data-demo-line]", { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut" });
    },
    { scope: root, dependencies: [tab] },
  );

  const Panel = PANELS[tab];
  return (
    <section ref={root} id="demo" aria-labelledby="demo-title" className="scroll-mt-24 border-t border-line bg-bg py-section">
      <div className="mx-auto max-w-[1104px] px-6">
        <div data-demo-head className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="text-caption font-medium uppercase tracking-[0.08em] text-ink-muted">Product tour</p>
            <h2 id="demo-title" className="mt-4 max-w-[620px] text-balance text-h2">
              See what you get, before you connect.
            </h2>
            <p className="mt-5 max-w-[560px] text-body text-ink-muted">
              A walk through the product on a sample account: how it reads campaign health, spots trends, raises alerts, recommends what to do
              and answers questions.
            </p>
          </div>
          <a href={WALKTHROUGH_URL} className="btn btn-primary justify-self-start">
            Request a walkthrough
          </a>
        </div>

        <div data-demo-frame className="mt-12 overflow-hidden rounded-[24px] bg-surface p-2 shadow-[0_40px_80px_-48px_rgb(43_46_112/0.5)]">
          {/* tab bar */}
          <div role="tablist" aria-label="Product tour" className="flex gap-1 overflow-x-auto p-1">
            {TABS.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={t === tab}
                onClick={() => {
                  setAuto(false);
                  setTab(t);
                }}
                className={`relative shrink-0 overflow-hidden rounded-xl px-4 py-2.5 text-small transition-colors ${t === tab ? "bg-raised font-medium text-ink shadow-[0_1px_2px_rgb(35_36_46/0.08)]" : "text-ink-muted hover:text-ink"}`}
              >
                {t}
                {t === tab && auto && visible && (
                  <span key={t} aria-hidden="true" className="absolute inset-x-3 bottom-1 h-0.5 origin-left rounded bg-gold" style={{ animation: `demo-progress ${DWELL}s linear forwards` }} />
                )}
              </button>
            ))}
          </div>
          {/* panel */}
          <div className="rounded-[18px] bg-raised">
            <div className="flex flex-wrap items-center gap-3 border-b border-line px-6 py-3.5 text-caption">
              <span className="text-small font-medium">Northfield Institute</span>
              <span className="text-ink-muted">All platforms · last 7 days · updated today, 6:00 am</span>
              <span className="ml-auto rounded-full bg-butter/70 px-2.5 py-0.5 text-gold-text">Sample data</span>
            </div>
            <div key={tab} data-demo-panel role="tabpanel" aria-label={tab} className="min-h-[400px]">
              <Panel />
            </div>
          </div>
        </div>
      </div>
      <style>{`@keyframes demo-progress { from { transform: scaleX(0) } to { transform: scaleX(1) } }`}</style>
    </section>
  );
}
