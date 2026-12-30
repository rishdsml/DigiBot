"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/dashboard-api";
import { TrendChart } from "./TrendChart";
import { ErrorState, STATE_BTN, StateCard } from "./ErrorState";
import { CATEGORY, type Category, type Recommendation } from "./Recommendations";

/**
 * Campaigns, laid out as Google Ads lays out its own Campaigns page: scorecards for the period,
 * the performance chart, then one row per campaign with a total row.
 * Every figure is the campaign-trends response as it comes (mock-dashboard.ts), nothing derived;
 * the only addition is which recommendation, if any, names the campaign.
 */
type Totals = { spend: number; conversions: number; clicks: number; impressions: number; cpa: number; cpc: number; ctr: number };
type Trends = Record<string, { period_total: Totals }>;

const RANGE = "LAST_7_DAYS";
const inr = (v: number, d = 2) => "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
const int = (v: number) => v.toLocaleString("en-IN");

const COLS: { id: keyof Totals; label: string; fmt: (v: number) => string }[] = [
  { id: "spend", label: "Cost", fmt: (v) => inr(v) },
  { id: "impressions", label: "Impr.", fmt: int },
  { id: "clicks", label: "Clicks", fmt: int },
  { id: "ctr", label: "CTR", fmt: (v) => `${v.toFixed(2)}%` },
  { id: "cpc", label: "Avg. CPC", fmt: (v) => inr(v) },
  { id: "conversions", label: "Conversions", fmt: (v) => v.toFixed(2) },
  { id: "cpa", label: "Cost / conv.", fmt: (v) => inr(v) },
];

const SCORECARDS: (keyof Totals)[] = ["spend", "conversions", "clicks", "impressions", "cpa", "ctr"];

export function Campaigns() {
  const [trends, setTrends] = useState<Trends | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const [flags, setFlags] = useState<Record<string, Category>>({});
  const [sort, setSort] = useState<{ by: keyof Totals; dir: 1 | -1 }>({ by: "spend", dir: -1 });

  useEffect(() => {
    api
      .campaignTrends(RANGE)
      .then((r) => (setTrends(r.trends as Trends), setError(null)))
      .catch((e) => setError(e ?? true));
    // which campaign each recommendation is about, as the recommendation names it
    Promise.allSettled([api.recommendations["spend-efficiency"](RANGE), api.recommendations["scale-best-ad"](RANGE)]).then((rs) => {
      const f: Record<string, Category> = {};
      rs.forEach((r) => {
        if (r.status !== "fulfilled") return;
        (r.value.recommendations as Recommendation[]).forEach((rec) => {
          const name = typeof rec.summary.evidence.campaign === "string" ? rec.summary.evidence.campaign : rec.summary.title;
          f[name] = rec.category;
        });
      });
      setFlags(f);
    });
  }, [attempt]);

  const total = trends?.Aggregate?.period_total;
  const rows = trends
    ? Object.entries(trends)
        .filter(([n]) => n !== "Aggregate")
        .sort((a, b) => (a[1].period_total[sort.by] - b[1].period_total[sort.by]) * sort.dir)
    : [];

  return (
    <div className="pt-10 sm:pt-12">
      <header className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <p className="dv-d">Google Ads</p>
          <h1 className="mt-1 text-[clamp(28px,3vw,36px)] font-semibold leading-[1.15] tracking-[-0.02em]">Campaigns</h1>
        </div>
        <p className="dv-chip rounded-full px-4 py-2 text-[13px] font-medium leading-5">Last 7 days · 7 – 13 Dec 2026</p>
      </header>

      {error ? (
        <ErrorState what="your campaigns" error={error} onRetry={() => (setError(null), setAttempt((a) => a + 1))} minH={360} className="mt-8" />
      ) : trends && rows.length === 0 ? (
        <StateCard
          kind="empty"
          minH={360}
          className="mt-8"
          title="No campaigns in this account yet"
          body="Once a campaign runs in Google Ads, it shows here with its spend, clicks and conversions, and the agents start checking it."
        >
          <a href="https://ads.google.com" target="_blank" rel="noopener noreferrer" className={STATE_BTN}>
            Open Google Ads
          </a>
        </StateCard>
      ) : (
        <>
          {/* scorecards */}
          <section aria-label="Period totals" className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {SCORECARDS.map((k) => {
              const c = COLS.find((x) => x.id === k)!;
              return (
                <div key={k} className="dv-surface p-4 sm:p-5">
                  <p className="dv-d">{c.label === "Impr." ? "Impressions" : c.label}</p>
                  <p className="mt-2 text-[22px] font-semibold leading-7 tracking-[-0.01em] tabular-nums">{total ? c.fmt(total[k]) : "—"}</p>
                </div>
              );
            })}
          </section>

          {/* the chart: the dashboard's own trend chart, same data */}
          <div className="mt-4">
            <TrendChart dateRange={RANGE} />
          </div>

          {/* the table */}
          <section aria-labelledby="camp-table" className="dv-surface mt-4 overflow-hidden">
            <div className="flex items-center gap-3 px-5 pb-3 pt-5 sm:px-6">
              <h2 id="camp-table" className="flex-1 text-[16px] font-semibold leading-6">
                All campaigns
              </h2>
              <span className="dv-d">{rows.length} campaigns</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] border-collapse text-small">
                <thead>
                  <tr className="dv-rule border-y text-left">
                    <th scope="col" className="px-5 py-3 font-medium dv-t-2 sm:px-6">
                      Campaign
                    </th>
                    {COLS.map((c) => {
                      const on = sort.by === c.id;
                      return (
                        <th key={c.id} scope="col" aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className="px-3 py-1.5 text-right font-medium">
                          <button
                            type="button"
                            onClick={() => setSort({ by: c.id, dir: on ? (sort.dir === 1 ? -1 : 1) : -1 })}
                            className={`inline-flex h-9 items-center gap-1 rounded-[10px] px-2 hover:bg-ink/[0.05] ${on ? "text-ink" : "dv-t-2"}`}
                          >
                            {c.label}
                            <svg viewBox="0 0 12 12" className={`size-3 transition-transform ${on ? "" : "opacity-0"} ${on && sort.dir === 1 ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                              <path d="M6 2.5v7M3 6.5l3 3 3-3" />
                            </svg>
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([name, { period_total: t }]) => {
                    const flag = flags[name];
                    return (
                      <tr key={name} className="dv-rule border-b transition-colors hover:bg-ink/[0.025]">
                        <th scope="row" className="px-5 py-4 text-left font-semibold sm:px-6">
                          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span>{name}</span>
                            {flag && (
                              <a href={`/dashboard#rec-${flag}`} className={`${CATEGORY[flag].badge} rounded-full px-2 py-0.5 text-[12px] font-medium leading-4 hover:underline`}>
                                {CATEGORY[flag].label}
                              </a>
                            )}
                          </span>
                        </th>
                        {COLS.map((c) => (
                          <td key={c.id} className="px-5 py-4 text-right tabular-nums">
                            {c.fmt(t[c.id])}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
                {total && (
                  <tfoot>
                    <tr className="bg-[var(--dv-subtle)] font-semibold">
                      <th scope="row" className="px-5 py-4 text-left sm:px-6">
                        Total: account
                      </th>
                      {COLS.map((c) => (
                        <td key={c.id} className="px-5 py-4 text-right tabular-nums">
                          {c.fmt(total[c.id])}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
