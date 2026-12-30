"use client";

import { useEffect, useState } from "react";
import gsap from "gsap";
import { api } from "@/lib/dashboard-api";
import { Collapse, REDUCE, useStale } from "./motion";
import { RecommendationCard } from "./RecommendationCard";
import { RecommendationDetail } from "./RecommendationDetail";
import { ErrorState, RetryButton, STATE_BTN, StateCard } from "./ErrorState";
import { DigibotOops } from "@/components/DigibotOops";

export type Category = "SPEND_EFFICIENCY" | "SCALE_BEST_AD" | "ZERO_CONVERSION_SPEND";

export type MetricEvidence = {
  metric: string;
  value: number | string | null;
  comparison?: number | null;
  comparison_label?: string;
  deviation_percentage?: number;
  share_percentage?: number;
};

export type KeywordEvidence = {
  criterion_id: string | number;
  keyword: string;
  match_type: string;
  spend: number;
  clicks: number;
  impressions: number;
  cpc: number | null;
  ctr: number | null;
};

export type Recommendation = {
  category: Category;
  summary: {
    title: string;
    finding: string;
    evidence: Record<string, number | string | null>;
    action: string;
  };
  detail: {
    finding: string;
    evidence: MetricEvidence[] | KeywordEvidence[];
    investigation: string[];
    recommended_actions: string[];
  };
};

export const CATEGORY: Record<Category, { label: string; badge: string }> = {
  SPEND_EFFICIENCY: { label: "Spend efficiency", badge: "badge-watch" },
  SCALE_BEST_AD: { label: "Scale best ad", badge: "badge-stable" },
  ZERO_CONVERSION_SPEND: { label: "Zero-conversion spend", badge: "badge-attention" },
};

export const money = (v: unknown, d = 0) =>
  typeof v === "number"
    ? "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d })
    : "—";

export const num = (v: unknown) => (typeof v === "number" ? v.toLocaleString("en-IN") : "—");

const ENDPOINTS = ["spend-efficiency", "scale-best-ad", "zero-conversion-spend"] as const;

export function Recommendations({ dateRange }: { dateRange: string }) {
  const [items, setItems] = useState<Recommendation[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0); // Try again re-runs the requests
  const [open, setOpen] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [missed, setMissed] = useState(0); // how many of the three checks didn't arrive (some did)
  const [wanted, setWanted] = useState<string | null>(null); // the recommendation a link or notification asked for

  useEffect(() => {
    setLoading(true);
    setError(null);
    setOpen(null);
    Promise.allSettled(ENDPOINTS.map((e) => api.recommendations[e](dateRange))).then((results) => {
      if (results.every((r) => r.status === "rejected")) setError((results[0] as PromiseRejectedResult).reason ?? true);
      setMissed(results.filter((r) => r.status === "rejected").length);
      setItems(results.flatMap((r) => (r.status === "fulfilled" ? r.value.recommendations ?? [] : [])));
      setLoading(false);
    });
  }, [dateRange, attempt]);

  // once the detail has opened, bring it into view if it ran past the screen (after, never during, the open)
  const reveal = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const over = r.bottom - (window.innerHeight - 24);
    if (over <= 0) return;
    // never scroll its own row up under the nav: the row stays in view, the detail fills below
    const rowTop = (el.previousElementSibling ?? el).getBoundingClientRect().top;
    const y = window.scrollY + Math.min(over, rowTop - 112);
    window.scrollTo({ top: y, behavior: window.matchMedia(REDUCE).matches ? "auto" : "smooth" });
  };

  // opened from elsewhere (the overview's spend tile)
  useEffect(() => {
    const onOpen = (e: Event) => {
      const c = (e as CustomEvent<Category>).detail;
      setOpen(c);
      setWanted(c);
    };
    window.addEventListener("dv:open-rec", onOpen);
    return () => window.removeEventListener("dv:open-rec", onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const [shown, busy] = useStale(items, loading);
  if (!shown) {
    return (
      <div className="dv-surface mt-8 divide-y divide-line overflow-hidden">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse bg-surface/30" />
        ))}
      </div>
    );
  }

  // a link or notification asked for a recommendation that isn't in this period's results (fixed,
  // or the period moved on). Only said when every check arrived: otherwise the partial bar covers it.
  const gone = wanted && !loading && missed === 0 && !shown.some((r) => r.category === wanted);
  const goneBar = gone && (
    <div role="status" className="dv-rule flex flex-wrap items-center gap-3 border-b bg-[var(--dv-subtle)] px-5 py-3 sm:px-8">
      <DigibotOops kind="search" className="h-auto w-12 shrink-0" />
      <p className="min-w-[200px] flex-1 text-[14px] leading-[22px]">
        <span className="font-semibold">That recommendation isn&apos;t here anymore.</span>{" "}
        <span className="dv-t-2">
          {CATEGORY[wanted as Category] ? `The “${CATEGORY[wanted as Category].label}” check found nothing for this period: it may already be fixed.` : "The link may be old."}{" "}
          {shown.length ? "Here's what the agents suggest now." : ""}
        </span>
      </p>
      <button
        type="button"
        onClick={() => {
          setWanted(null);
          history.replaceState(null, "", location.pathname + location.search); // a reload doesn't ask again
        }}
        className={`${STATE_BTN} w-full sm:w-auto`}
      >
        Got it
      </button>
    </div>
  );

  if (error) return <ErrorState what="the recommendations" error={error} onRetry={() => setAttempt((a) => a + 1)} className="mt-8" minH={240} />;
  // some of the checks didn't arrive: say so above what did, with Try again for the rest
  const partial = missed > 0 && (
    <div role="status" className="dv-rule flex flex-wrap items-center gap-3 border-b px-5 py-3 sm:px-8">
      <DigibotOops kind="failed" className="h-auto w-12 shrink-0" />
      <p className="min-w-[200px] flex-1 text-[14px] leading-[22px]">
        <span className="font-semibold">{missed === 1 ? "One check" : `${missed} checks`} didn&apos;t load.</span>{" "}
        <span className="dv-t-2">{shown.length ? "What did load is below." : "The others found nothing to fix."}</span>
      </p>
      <div className="w-full sm:w-auto [&>button]:w-full">
        <RetryButton onRetry={() => setAttempt((a) => a + 1)} />
      </div>
    </div>
  );

  if (shown.length === 0) {
    return (
      <div className="dv-surface mt-8 overflow-hidden">
        {goneBar}
        {partial}
        {missed > 0 ? null : (
          <StateCard
            kind="clear"
            size="md"
            bare
            minH={240}
            title="Nothing to fix right now"
            body="The agents checked spend efficiency, your best ads and spend with no conversions for this period, and found nothing that needs you."
          />
        )}
      </div>
    );
  }

  return (
    <div data-busy={busy} className="dv-surface mt-8 overflow-hidden">
      {goneBar}
      {partial}
      {shown.map((r, i) => (
        <div key={r.category} className="relative">
          {/* inset hairline between rows, as in the insights list */}
          {i > 0 && <span aria-hidden="true" className="absolute inset-x-4 top-0 z-[1] h-px bg-[var(--dv-line)] sm:inset-x-6 lg:inset-x-8" />}
          <RecommendationCard
            rec={r}
            open={open === r.category}
            onOpen={() => setOpen((o) => (o === r.category ? null : r.category))}
          />
          <Collapse open={open === r.category} className="dv-detail" onOpened={reveal}>
            <RecommendationDetail rec={r} onClose={() => setOpen(null)} />
          </Collapse>
        </div>
      ))}
    </div>
  );
}