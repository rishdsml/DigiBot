"use client";

import { CATEGORY, money, num, type Recommendation } from "./Recommendations";

function stats(rec: Recommendation): [string, string][] {
  const e = rec.summary.evidence;
  switch (rec.category) {
    case "SPEND_EFFICIENCY":
      return [["CPA", money(e.cpa, 2)], ["Account CPA", money(e.account_cpa, 2)]];
    case "SCALE_BEST_AD":
      return [["Conversions", num(e.conversions)], ["CPA", money(e.cpa, 2)]];
    default:
      return [["Spend, no conversions", money(e.total_spend)], ["Keywords", num(e.flagged_keywords)]];
  }
}

/** One feed row: identity, finding, the two figures, and the way into its detail. */
export function RecommendationCard({
  rec, open, onOpen,
}: {
  rec: Recommendation;
  open: boolean;
  onOpen: () => void;
}) {
  const meta = CATEGORY[rec.category];

  return (
    <article
      data-flip-id={`rec-${rec.category}`}
      data-open={open}
      className="dv-row relative grid gap-x-8 gap-y-4 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto_auto] lg:items-center lg:px-8"
    >
      {/* what and where */}
      <div className="min-w-0">
        <h3 className="text-[18px] font-semibold leading-6 tracking-[-0.01em] text-ink">{meta.label}</h3>
        <p className="dv-k mt-1">{rec.summary.title}</p>
      </div>

      {/* why */}
      <p className="max-w-[60ch] text-[14px] leading-[22px] dv-t-2">{rec.summary.finding}</p>

      {/* the evidence: two figures, one hairline before them on wide screens */}
      <dl className="dv-rule grid grid-cols-2 gap-6 lg:w-[256px] lg:border-l lg:pl-8">
        {stats(rec).map(([k, v]) => (
          <div key={k} className="flex min-w-0 flex-col justify-end">
            <dt className="dv-d">{k}</dt>
            <dd className="dv-fig mt-1 text-[24px]">{v}</dd>
          </div>
        ))}
      </dl>

      <button
        type="button"
        onClick={onOpen}
        aria-expanded={open}
        aria-label={`View details: ${meta.label}`}
        className="dv-press flex h-10 items-center justify-center gap-2 justify-self-start dv-btn-tonal rounded-[12px] px-4 text-[14px] font-medium after:absolute after:inset-0 after:content-[''] lg:justify-self-end"
      >
        View details
        <svg viewBox="0 0 16 16" className="dv-chev size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
    </article>
  );
}