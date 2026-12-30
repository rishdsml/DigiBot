"use client";

import { useState } from "react";
import { CATEGORY, money, num, type KeywordEvidence, type MetricEvidence, type Recommendation } from "./Recommendations";

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function fmt(metric: string, v: unknown) {
  if (!isNum(v)) return typeof v === "string" ? v.replaceAll("_", " ").toLowerCase() : "—";
  const m = metric.toLowerCase();
  if (m.includes("roas")) return `${v.toFixed(2)}x`;
  if (m.includes("ctr")) return `${v.toFixed(2)}%`;
  if (m.includes("cpa") || m.includes("cpc")) return money(v, 2);
  if (m.includes("spend") || m.includes("value")) return money(v);
  return v.toLocaleString("en-IN");
}

export function RecommendationDetail({ rec, onClose }: { rec: Recommendation; onClose: () => void }) {
  const meta = CATEGORY[rec.category];

  return (
    <article className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="dv-d truncate">
            {meta.label} · {rec.summary.title}
          </p>
          <h3 className="mt-2 max-w-[52ch] text-[22px] font-semibold leading-8 tracking-[-0.02em]">{rec.summary.finding}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="dv-control dv-press grid size-10 shrink-0 place-items-center rounded-[12px]"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="m4 4 8 8M12 4l-8 8" /></svg>
        </button>
      </div>

      <div className="dv-sheet mt-6 p-4 sm:p-6">
        {rec.category === "ZERO_CONVERSION_SPEND" ? (
          <ZeroConversion rec={rec} />
        ) : (
          <EvidenceGrid items={rec.detail.evidence as MetricEvidence[]} />
        )}
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-12">
        <List title="What to check" items={rec.detail.investigation} />
        <List title="What to do" items={rec.detail.recommended_actions} numbered />
      </div>
    </article>
  );
}

/* Spend efficiency + scale best ad */
function EvidenceGrid({ items }: { items: MetricEvidence[] }) {
  const shown = items.filter((i) => i.value !== null && i.value !== undefined);

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
      {shown.map((i) => {
        const hasShare = isNum(i.share_percentage);
        const hasComp = !hasShare && isNum(i.value) && isNum(i.comparison) && i.comparison !== 0;
        const dev = isNum(i.deviation_percentage)
          ? i.deviation_percentage
          : hasComp
            ? ((i.value as number) / (i.comparison as number) - 1) * 100
            : null;
        const good = i.metric.toLowerCase().includes("roas") ? (dev ?? 0) > 0 : (dev ?? 0) < 0;

        return (
          <div key={i.metric}>
            <dt className="dv-d">{i.metric}</dt>
            <dd className="dv-fig mt-1 text-[24px] capitalize">{fmt(i.metric, i.value)}</dd>
            {hasShare && (
              <dd className="dv-d mt-1">{i.share_percentage!.toFixed(1)}% of account</dd>
            )}
            {hasComp && (
              <dd className="dv-d mt-1 flex flex-wrap items-center gap-2">
                vs {fmt(i.metric, i.comparison)} avg
                {dev !== null && (
                  <span className={`badge ${good ? "badge-stable" : "badge-attention"}`}>
                    {dev > 0 ? "+" : "−"}
                    {Math.abs(dev).toFixed(0)}%
                  </span>
                )}
              </dd>
            )}
          </div>
        );
      })}
    </dl>
  );
}

/* Zero-conversion spend */
function ZeroConversion({ rec }: { rec: Recommendation }) {
  const e = rec.summary.evidence;
  const rows = rec.detail.evidence as KeywordEvidence[];
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 5);

  return (
    <>
      <dl className="grid grid-cols-3 gap-6">
        <div>
          <dt className="dv-d">Spend, no conversions</dt>
          <dd className="dv-fig mt-1 text-[24px]">{money(e.total_spend)}</dd>
        </div>
        <div>
          <dt className="dv-d">Clicks</dt>
          <dd className="dv-fig mt-1 text-[24px]">{num(e.total_clicks)}</dd>
        </div>
        <div>
          <dt className="dv-d">Share of account spend</dt>
          <dd className="dv-fig mt-1 text-[24px]">
            {isNum(e.spend_share_percentage) ? `${e.spend_share_percentage.toFixed(1)}%` : "—"}
          </dd>
        </div>
      </dl>

      <div className="dv-rule relative -mx-4 mt-6 overflow-x-auto border-t px-4 pt-2 sm:-mx-6 sm:px-6">
        <table className="dtable dtable-compact min-w-[560px]">
          <thead>
            <tr>
              <th scope="col">Keyword</th>
              <th scope="col">Match</th>
              <th scope="col" className="num">Clicks</th>
              <th scope="col" className="num">CPC</th>
              <th scope="col" className="num">Spend</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((k) => (
              <tr key={k.criterion_id}>
                <th scope="row" className="font-medium !text-ink">{k.keyword}</th>
                <td className="capitalize text-ink-muted">{k.match_type?.toLowerCase()}</td>
                <td className="num">{k.clicks.toLocaleString("en-IN")}</td>
                <td className="num">{money(k.cpc, 2)}</td>
                <td className="num font-medium">{money(k.spend)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rows.length > 5 && (
        <button type="button" onClick={() => setAll(!all)} className="link-draw mt-4 text-small font-medium dv-t-primary">
          {all ? "Show fewer" : `Show all ${rows.length} keywords`}
        </button>
      )}
    </>
  );
}

function List({ title, items, numbered }: { title: string; items: string[]; numbered?: boolean }) {
  // "What to do" is the outcome of the panel, so its title and step numbers carry the primary colour
  return (
    <div>
      <p className={`text-[15px] font-semibold leading-6 ${numbered ? "dv-t-strong" : ""}`}>{title}</p>
      <ol className="mt-3">
        {items.map((t, i) => (
          <li key={i} className="dv-rule flex items-start gap-3 border-t py-3 text-[14px] leading-[22px] text-ink/80">
            {numbered ? <span className="tabular-nums font-semibold dv-t-primary">0{i + 1}</span> : null}
            <span>{t}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}