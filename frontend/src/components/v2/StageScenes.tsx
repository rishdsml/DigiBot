"use client";

import { useEffect, useState } from "react";
import { ACCOUNTS } from "@/components/dash-v3/Dashboard";
import { KPICards } from "@/components/dash-v3/KPICards";
import { AISummary } from "@/components/dash-v3/AISummary";
import { MorningBrief } from "@/components/dash-v3/MorningBrief";
import { type Category, type Recommendation } from "@/components/dash-v3/Recommendations";
import { RecommendationCard } from "@/components/dash-v3/RecommendationCard";
import { RecommendationDetail } from "@/components/dash-v3/RecommendationDetail";
import { DigibotArt, DigibotChat } from "@/components/dash-v3/Digibot";
import { Collapse } from "@/components/dash-v3/motion";
import { api } from "@/lib/dashboard-api";
import { Scene, type Beat, type Kit } from "./scene";
import { DIGIBOT_QA } from "./digibot-qa";

/**
 * The landing's product scenes, played on the real dashboard (scene.tsx): the three big stages
 * (play while on screen) and the four overview tiles (play while hovered). Every screen is the
 * dashboard's own components on its own mock data; a cursor uses the dashboard's own buttons and
 * the camera zooms in on what each feature does. Nothing here changes a figure or a word.
 */

const RANGE = "LAST_7_DAYS";
const ACC = ACCOUNTS[0];

/* ---------------- shared screens ---------------- */

/** the dashboard's section heading, as it sets it */
function Head({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h3 className="text-[26px] font-semibold leading-8 tracking-[-0.02em]">{title}</h3>
      <p className="mt-1 text-[15px] leading-6 dv-t-2">{sub}</p>
    </div>
  );
}

const ENDPOINTS = ["spend-efficiency", "scale-best-ad", "zero-conversion-spend"] as const;

/** the Recommendations feed, as Recommendations lays it out; the rows' own View details buttons open them */
function RecList({ className = "mt-8" }: { className?: string }) {
  const [recs, setRecs] = useState<Recommendation[] | null>(null);
  const [open, setOpen] = useState<Category | null>(null);
  useEffect(() => {
    Promise.all(ENDPOINTS.map((e) => api.recommendations[e](RANGE))).then((r) => setRecs(r.flatMap((x) => x.recommendations ?? [])));
  }, []);
  if (!recs)
    return (
      <div className={`dv-surface divide-y divide-line overflow-hidden ${className}`}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse bg-surface/30" />
        ))}
      </div>
    );
  return (
    <div className={`dv-surface overflow-hidden ${className}`}>
      {recs.map((r, i) => (
        <div key={r.category} data-rec={r.category} className="relative">
          {i > 0 && <span aria-hidden="true" className="absolute inset-x-4 top-0 z-[1] h-px bg-[var(--dv-line)] sm:inset-x-6 lg:inset-x-8" />}
          <RecommendationCard rec={r} open={open === r.category} onOpen={() => setOpen((o) => (o === r.category ? null : r.category))} />
          <Collapse open={open === r.category} className="dv-detail">
            <RecommendationDetail rec={r} onClose={() => setOpen(null)} />
          </Collapse>
        </div>
      ))}
    </div>
  );
}

// Digibot's questions and answers: the brief's two samples, figures from the mock data (digibot-qa.ts).
// CONTEXT is no longer shown as chips; Digibot's thinking step still names the account and range from it.
const CONTEXT = [
  { k: "Account", v: `${ACC.name} · ${ACC.platform}` },
  { k: "Date range", v: "Last 7 days" },
  { k: "Viewing", v: "Account Overview" },
];
const chat = (detail: Record<string, unknown>) => window.dispatchEvent(new CustomEvent("dv:film-chat", { detail }));

/** Digibot's panel, as the dashboard's drawer sets it */
function DigibotPanel() {
  return (
    <div className="flex h-full flex-col bg-raised [&_[role=log]]:[scrollbar-width:none]">
      <div className="dv-rule flex items-center gap-3 border-b px-6 py-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[linear-gradient(180deg,#eef3fb_0%,#d6e3f6_50%,#b9cff0_100%)] shadow-[0_0_0_1px_rgb(55_59_139/0.14)]">
          <DigibotArt className="size-9" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-semibold leading-6">Digibot</p>
          <p className="dv-d">AI Assistant</p>
        </div>
      </div>
      <DigibotChat context={CONTEXT} onGo={() => {}} />
    </div>
  );
}

/* ---------------- what the cursor reaches for ---------------- */

const spendTile = (k: Kit) => k.q(".dv-spend");
const spendFigure = (k: Kit) => k.q(".dv-spend dd");
const insightRows = (k: Kit): HTMLButtonElement[] => [
  ...(k
    .qa("h3")
    .find((h) => h.textContent === "AI Insights")
    ?.closest("section")
    ?.querySelectorAll<HTMLButtonElement>("button[aria-expanded]") ?? []),
];
const closeInsights = (k: Kit, keep?: Element) => insightRows(k).forEach((b) => b !== keep && b.getAttribute("aria-expanded") === "true" && b.click());
const recRow = (k: Kit, j: number) => k.qa("[data-rec]")[j];
const viewBtn = (row?: Element) => row?.querySelector<HTMLButtonElement>('button[aria-label^="View details"]') ?? null;
const closeRecs = (k: Kit) => k.qa("[data-rec]").forEach((r) => r.querySelector(".dv-detail") && viewBtn(r)?.click());
const evidence = (row?: Element) => row?.querySelector(".dv-detail .dv-sheet") ?? row?.querySelector(".dv-detail") ?? null;

/**
 * An insight: the cursor goes to its row (the camera follows only if the row is out of view), clicks,
 * and the camera moves in to read the finding it opened; then pulls back out.
 */
function readInsight(k: Kit, j: number, z: number): Beat {
  return {
    ms: 5000,
    run: () => {
      const b = insightRows(k)[j];
      if (!b) return;
      k.go(b, { fx: 0.22, fy: 0.3 });
      k.at(1100, () => {
        closeInsights(k, b);
        k.press(b);
      });
      k.at(1700, () => k.closer(null, z, { ay: 0.2 }));
      k.at(3900, () => k.out());
    },
  };
}

/** a recommendation: the cursor clicks View details, then moves down into the evidence; the camera reads it close, then pulls out */
function readRec(k: Kit, j: number, z: number): Beat {
  return {
    ms: 6400,
    run: () => {
      const row = recRow(k, j);
      const btn = viewBtn(row);
      if (!row || !btn) return;
      k.go(btn);
      k.at(1100, () => k.press(btn));
      k.at(1900, () => k.go(evidence(row), { fx: 0.3, fy: 0.25, ms: 1100 }));
      k.at(3100, () => k.closer(null, z, { ay: 0.22 }));
      k.at(5300, () => k.out());
    },
  };
}

/**
 * Digibot: the cursor clicks into the question field and the camera moves in on it; as the question is
 * typed the camera tracks the caret left to right; the cursor presses Send and the camera pulls back,
 * then moves in on Digibot's thinking while the steps tick, and pulls back to read the answer.
 */
function askBeats(k0: { typeZ: number; thinkZ: number; qa: [string, string][] }): Beat[] {
  const input = (k: Kit) => k.q("form input") as HTMLInputElement | null;
  const one = ([question, answer]: [string, string], first: boolean): Beat[] => [
    {
      ms: 1600,
      run: (k) => {
        if (first) chat({ type: "reset" });
        k.go(input(k), { fx: 0.12 });
      },
    },
    {
      ms: question.length * 65 + 900,
      run: (k) => {
        k.press();
        k.cursor(false); // the pointer steps aside while typing
        k.closer(input(k), k0.typeZ, { fx: 0, ax: 0.18, ms: 700 });
        for (let i = 1; i <= question.length; i++)
          k.at(700 + i * 65, () => {
            chat({ type: "type", text: question.slice(0, i) });
            if (i % 2 === 0 || i === question.length) k.at(20, () => k.caret(input(k), k0.typeZ));
          });
      },
    },
    {
      ms: 4400,
      run: (k) => {
        k.go(k.q('[aria-label="Send"]'), { ms: 600 });
        k.at(700, () => {
          k.press();
          chat({ type: "ask", text: question });
        });
        k.at(900, () => k.out(900));
        k.at(1500, () => {
          k.cursor(false);
          k.closer(k.q("[role=log] .dv-status") ?? k.q("[role=log]"), k0.thinkZ, { fx: 0, fy: 0.5, ax: 0.06, ay: 0.4 });
        });
        [0, 1, 2].forEach((i) => k.at(1900 + i * 700, () => chat({ type: "step", i })));
      },
    },
    {
      ms: 5200,
      run: (k) => {
        chat({ type: "answer", text: answer });
        k.at(300, () => k.home());
        k.at(1500, () => {
          const cta = k.qa("[role=log] button").filter((b) => b.textContent?.includes("See recommendations")).pop();
          if (cta) k.go(cta);
        });
      },
    },
  ];
  return [...k0.qa.flatMap((p, i) => one(p, i === 0)), { ms: 1800, run: (k) => k.cursor(false) }];
}

/* ---------------- the three big stages ---------------- */

/** See: the cursor reads the spend figure (camera in, out), then opens three insights one by one */
const SEE = (k: Kit): Beat[] => [
  { ms: 1500, run: () => k.go(spendFigure(k), { fx: 0.7, fy: 0.7 }) },
  {
    ms: 2600,
    run: () => {
      k.closer(null, 1.5);
      k.at(1700, () => k.out());
    },
  },
  readInsight(k, 0, 1.45),
  readInsight(k, 1, 1.45),
  readInsight(k, 2, 1.45),
  { ms: 1800, run: () => (closeInsights(k), k.home(), k.cursor(false)) },
];

/** See · Account Overview: KPI cards and AI Insights, as on the dashboard */
export function StageSee() {
  return (
    <Scene design={1040} ratio={0.6} beats={useBeats(SEE)} reset={(k) => closeInsights(k)}>
      <div className="p-6 sm:p-8">
        <Head title="Account Overview" sub="Your account at a glance." />
        <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
          <KPICards dateRange={RANGE} />
          <AISummary dateRange={RANGE} />
        </div>
      </div>
    </Scene>
  );
}

/** Act: the cursor opens each recommendation and moves down into its evidence */
const ACT = (k: Kit): Beat[] => [
  readRec(k, 0, 1.4),
  readRec(k, 1, 1.4),
  readRec(k, 2, 1.4),
  { ms: 2200, run: () => (closeRecs(k), k.home(), k.cursor(false)) },
];

/** Act · Recommendations */
export function StageAct() {
  return (
    <Scene design={1040} ratio={0.6} beats={useBeats(ACT)} reset={closeRecs}>
      <div className="p-6 sm:p-8">
        <Head title="Recommendations" sub="What the agents suggest you do next." />
        <RecList />
      </div>
    </Scene>
  );
}

// gentler zooms than the narrow column had: at the stage's full width a 1.9x close-up cut the question off
const ASK = askBeats({ typeZ: 1.35, thinkZ: 1.12, qa: DIGIBOT_QA });

/** Ask · Digibot's panel */
export function StageAsk() {
  return (
    // the stage's full 880 x 528, as See and Act above it (it was a 560px column, narrower and taller than theirs)
    <Scene ratio={0.6} late beats={ASK} reset={() => chat({ type: "reset" })}>
      <DigibotPanel />
    </Scene>
  );
}

/* ---------------- the four overview tiles (still at rest, play on hover) ---------------- */

/**
 * Beats that need the kit up front are written as (k) => Beat[]; the Scene hands them its kit
 * through a proxy, so they can be declared once.
 */
function useBeats(make: (k: Kit) => Beat[]): Beat[] {
  const [beats] = useState(() => {
    let kit: Kit | null = null;
    const proxy = new Proxy({} as Kit, { get: (_, p) => (kit as unknown as Record<string | symbol, unknown>)[p] });
    const list = make(proxy);
    return list.map((b) => ({ ms: b.ms, run: (k: Kit) => ((kit = k), b.run(k)) }));
  });
  return beats;
}

/** Unified intelligence: the cursor reads Total Spend close, then moves along the figures; the camera follows it */
const T_VIEW = (k: Kit): Beat[] => [
  { ms: 1200, run: () => k.go(spendFigure(k), { fx: 0.7, fy: 0.7 }) },
  { ms: 2000, run: () => k.closer(null, 1.6) },
  {
    ms: 1800,
    run: () => {
      const g = spendTile(k)?.nextElementSibling?.firstElementChild;
      k.go(g, { fx: 0.6, fy: 0.6, ms: 1100 });
    },
  },
  {
    ms: 1800,
    run: () => {
      const g = spendTile(k)?.nextElementSibling?.children[1];
      k.go(g, { fx: 0.6, fy: 0.6, ms: 1000 });
    },
  },
  { ms: 1800, run: () => (k.home(), k.cursor(false)) },
];
export function TileView() {
  return (
    <Scene mode="hover" fill design={600} beats={useBeats(T_VIEW)}>
      <div className="p-6">
        <KPICards dateRange={RANGE} />
      </div>
    </Scene>
  );
}

/** Intelligence dashboard: the cursor clicks View details, moves into the evidence, and the camera reads it close */
const T_RECS = (k: Kit): Beat[] => [
  { ms: 1300, run: () => k.go(viewBtn(recRow(k, 0))) },
  {
    ms: 4200,
    run: () => {
      const row = recRow(k, 0);
      k.press(viewBtn(row));
      k.at(800, () => k.go(evidence(row), { fx: 0.3, fy: 0.25 }));
      k.at(1700, () => k.closer(null, 1.45, { ay: 0.3 }));
    },
  },
  { ms: 1800, run: () => (closeRecs(k), k.home(), k.cursor(false)) },
];
export function TileRecs() {
  return (
    <Scene mode="hover" fill design={1000} rest={1.8} beats={useBeats(T_RECS)} reset={closeRecs}>
      <div className="p-6">
        <RecList className="" />
      </div>
    </Scene>
  );
}

const T_ASK = askBeats({ typeZ: 2.2, thinkZ: 1.4, qa: DIGIBOT_QA.slice(0, 1) });
export function TileAsk() {
  return (
    <Scene mode="hover" fill design={520} beats={T_ASK} reset={() => chat({ type: "reset" })}>
      <div className="h-[600px]">
        <DigibotPanel />
      </div>
    </Scene>
  );
}

/** Morning brief: the day buttons are small, so the camera moves in as the cursor reaches them; it turns Sunday on and Saturday off */
const day = (k: Kit, d: string) => k.qa("button.dv-day").find((b) => b.textContent?.trim() === d) ?? null;
const T_BRIEF = (k: Kit): Beat[] => [
  {
    ms: 1800,
    run: () => {
      k.go(day(k, "Sun"), { ms: 1000 });
      k.at(1000, () => k.closer(null, 1.6, { ax: 0.6, ay: 0.45 }));
    },
  },
  { ms: 1500, run: () => k.press(day(k, "Sun")) },
  { ms: 1800, run: () => (k.go(day(k, "Sat"), { ms: 700 }), k.at(900, () => k.press(day(k, "Sat")))) },
  { ms: 1800, run: () => (k.home(), k.cursor(false)) },
];
/** put the days back as the dashboard sets them (Mon to Sat) */
const resetBrief = (k: Kit) => {
  const sun = day(k, "Sun");
  const sat = day(k, "Sat");
  if (sun?.getAttribute("aria-pressed") === "true") sun.click();
  if (sat?.getAttribute("aria-pressed") === "false") sat.click();
};
export function TileBrief() {
  return (
    <Scene mode="hover" fill design={960} rest={2} beats={useBeats(T_BRIEF)} reset={resetBrief}>
      <div className="p-6">
        <MorningBrief />
      </div>
    </Scene>
  );
}