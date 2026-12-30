"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/dashboard-api";
import { AnimatedNumber, useStale } from "./motion";
import { CATEGORY, num, type Recommendation } from "./Recommendations";

/**
 * Account Overview · spend that took clicks but recorded no conversions. Figures are the
 * zero-conversion-spend recommendation's own evidence (API contract); nothing is derived
 * beyond what it sends. "See the keywords" opens that recommendation's detail.
 */
export function AvoidableSpend({ dateRange, onOpen }: { dateRange: string; onOpen: () => void }) {
  const [rec, setRec] = useState<Recommendation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.recommendations["zero-conversion-spend"](dateRange)
      .then((r) => setRec((r.recommendations?.[0] as Recommendation) ?? null))
      .catch(() => setRec(null))
      .finally(() => setLoading(false));
  }, [dateRange]);

  const [shown, busy] = useStale(rec, loading);
  if (!shown) {
    return loading ? <div data-reveal className="dv-surface mt-4 h-[136px] animate-pulse" /> : null;
  }

  const e = shown.summary.evidence;
  const spend = typeof e.total_spend === "number" ? e.total_spend : null;
  const share = typeof e.spend_share_percentage === "number" ? e.spend_share_percentage : null;
  const stats: [string, string][] = [
    ["Keywords", num(e.flagged_keywords)],
    ["Clicks", num(e.total_clicks)],
    ["Conversions", num(e.recorded_conversions)],
  ];

  return (
    <article
      data-reveal
      data-busy={busy}
      aria-labelledby="avoidable-title"
      className="dv-surface mt-4 grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] lg:items-center lg:gap-10"
    >
      {/* what it is, and the money */}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 id="avoidable-title" className="text-[16px] font-semibold leading-6">Spend without conversions</h3>
          <span data-sev className={`badge ${CATEGORY.ZERO_CONVERSION_SPEND.badge}`}>Needs attention</span>
        </div>
        <p className="mt-4 flex items-baseline gap-3">
          <span className="dv-fig-lead text-[44px] sm:text-[48px]">{spend !== null ? <AnimatedNumber value={spend} format="inr" /> : "—"}</span>
          <span className="dv-d">this period</span>
        </p>
      </div>

      {/* its share of the account's spend, then the three counts */}
      <div className="min-w-0">
        {share !== null && (
          <>
            <div className="flex items-baseline justify-between gap-4">
              <span className="dv-k">Share of account spend</span>
              <span className="dv-fig text-[15px]">{share}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--dv-subtle)]" role="img" aria-label={`${share}% of account spend`}>
              <span data-bar className="block h-full rounded-full bg-[var(--dv-accent)]" style={{ width: `${share}%` }} />
            </div>
          </>
        )}
        <dl className="mt-5 grid grid-cols-3 gap-4">
          {stats.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="dv-d">{k}</dt>
              <dd className="dv-fig mt-1 text-[22px]">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="dv-press dv-btn-tonal flex h-11 items-center justify-center gap-2 justify-self-start rounded-[12px] px-5 text-[14px] font-medium lg:justify-self-end"
      >
        See the keywords
        <svg viewBox="0 0 16 16" className="dv-nudge size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 8h10M9 4l4 4-4 4" />
        </svg>
      </button>
    </article>
  );
}
