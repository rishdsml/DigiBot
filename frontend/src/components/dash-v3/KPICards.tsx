"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/dashboard-api";
import { AnimatedNumber, useStale } from "./motion";
import { ErrorState, StateCard } from "./ErrorState";

type PrimaryKPIs = {
  spend: number;
  conversions: number;
  clicks: number;
  impressions: number;
};

type SecondaryKPIs = {
  ctr: number;
  cpc: number;
  cpa: number;
};

const inr = (v: number, d = 0) =>
  "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });

export function KPICards({ dateRange }: { dateRange: string }) {
  const [primary, setPrimary] = useState<PrimaryKPIs | null>(null);
  const [secondary, setSecondary] = useState<SecondaryKPIs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0); // Try again re-runs the requests

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([api.primaryKpis(dateRange), api.secondaryKpis(dateRange)])
      .then(([p, s]) => {
        setPrimary(p);
        setSecondary(s);
      })
      .catch((e) => setError(e ?? true))
      .finally(() => setLoading(false));
  }, [dateRange, attempt]);

  const [kp, busy] = useStale(primary && secondary ? { primary, secondary } : null, loading);
  if (error) return <ErrorState what="your account figures" error={error} onRetry={() => setAttempt((a) => a + 1)} minH={480} />;
  if (!kp) {
    if (loading) return <div data-reveal className="dv-surface h-[480px] animate-pulse" />;
  }
  // a new account, or a period with nothing running: one clear message instead of a wall of zeros
  if (!kp || (!kp.primary.spend && !kp.primary.clicks && !kp.primary.impressions && !kp.primary.conversions)) {
    return (
      <StateCard
        kind="empty"
        minH={480}
        title="No activity in this period yet"
        body="Google Ads recorded no spend, impressions or clicks for these dates. If a campaign has only just started, figures show here within a day. A longer date range may have some."
      />
    );
  }

  // Hierarchy: the four numbers that answer "is the account working?" lead; the supporting rates sit beneath.
  // figures glide to the new period's values (same formatting as before; CTR is shown as sent)
  const { primary: p, secondary: s } = kp;
  const n = (v: number, f: string) => <AnimatedNumber value={v} format={f} />;
  const primaryCards = [
    { label: "Total Spend", value: n(p.spend, "inr"), sub: "Period total", lead: true },
    { label: "Conversions", value: n(p.conversions, "int"), sub: "Period total" },
    { label: "CPA", value: n(s.cpa, "inr2"), sub: "Cost per acquisition" },
    { label: "Clicks", value: n(p.clicks, "int"), sub: "Period total" },
  ];

  const secondaryCards = [
    { label: "Impressions", value: n(p.impressions, "int"), sub: "Period total" },
    { label: "CTR", value: `${s.ctr}%`, sub: "Click-through rate" },
    { label: "CPC", value: n(s.cpc, "inr2"), sub: "Cost per click" },
  ];

  // Total Spend leads on the one gradient tile (the landing v2 hero's blue fall and butter glow, in motion);
  // the other primaries are equal white tiles; the supporting rates share one tile beneath them.
  const [lead, ...rest] = primaryCards;

  return (
    <div data-reveal data-busy={busy} className="grid gap-4 xl:h-full xl:grid-rows-[minmax(224px,1fr)_auto_auto]">
      {/* label top-left, figure bottom-left: the tile reads top to bottom like the white tiles */}
      <dl className="dv-spend flex min-h-[224px] flex-col justify-between gap-8 p-6 sm:p-8">
        {/* the landing v2 hero's blue fall and butter glow, drifting */}
        <div aria-hidden="true" className="dv-glow"><i /><i /><i /><s /><b /></div>
        <dt className="text-[16px] font-semibold leading-6 text-ink">{lead.label}</dt>
        <div>
          <dd className="dv-fig-lead text-[56px] sm:text-[72px]">{lead.value}</dd>
          <dd className="mt-2 text-[14px] font-medium leading-5 text-ink/70">{lead.sub}</dd>
        </div>
      </dl>

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {rest.map((c) => (
          <dl key={c.label} className="dv-surface flex min-w-0 flex-col p-4 sm:p-6">
            <dt className="dv-k">{c.label}</dt>
            <dd className="dv-fig mt-4 text-[22px] sm:text-[32px]">{c.value}</dd>
            <dd className="dv-d mt-1">{c.sub}</dd>
          </dl>
        ))}
      </div>

      <dl className="dv-surface grid grid-cols-3 py-4 sm:py-6">
        {secondaryCards.map((c, i) => (
          <div key={c.label} className={`dv-rule min-w-0 px-4 sm:px-6 ${i ? "border-l" : ""}`}>
            <dt className="dv-k">{c.label}</dt>
            <dd className="dv-fig mt-2 text-[18px] sm:text-[22px]">{c.value}</dd>
            <dd className="dv-d mt-1">{c.sub}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}