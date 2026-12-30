"use client";

import { Select } from "./Select";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { api } from "@/lib/dashboard-api";
import { AnimatedNumber, REDUCE, SlideThumb, formatNum, useStale, useTweenedSeries } from "./motion";
import { ErrorState, StateCard } from "./ErrorState";

type Metric = "spend" | "conversions" | "impressions" | "clicks";

const METRICS: { id: Metric; label: string; format: string }[] = [
  { id: "spend", label: "Cost", format: "inr" },
  { id: "conversions", label: "Conversions", format: "int" },
  { id: "impressions", label: "Impressions", format: "int" },
  { id: "clicks", label: "Clicks", format: "int" },
];

type DailyRow = {
  date: string;
  spend: number;
  conversions: number;
  clicks: number;
  impressions: number;
  cpa: number;
  cpc: number;
};

type CampaignData = {
  period_total: Omit<DailyRow, "date">; // the API sends no date on the period total
  daily: DailyRow[];
};

function niceMax(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * p).find((n) => n >= v * 1.08) ?? v;
}

const inr = (v: number, d = 0) =>
  "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });

const axis = (m: Metric, v: number) =>
  ["conversions", "impressions", "clicks"].includes(m)
    ? Math.round(v).toLocaleString("en-IN")
    : inr(v);

export function TrendChart({ dateRange, controls }: { dateRange: string; controls?: ReactNode }) {
  const [metric, setMetric] = useState<Metric>("spend");
  const [campaign, setCampaign] = useState("Aggregate");
  const [hover, setHover] = useState<number | null>(null);
  const [size, setSize] = useState({ w: 1200, h: 320 });
  const [trends, setTrends] = useState<Record<string, CampaignData> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0); // Try again re-runs the request
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const gid = useId();
  const w = size.w;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: Math.round(e.contentRect.width), h: Math.max(240, Math.round(e.contentRect.height)) })
    );
    ro.observe(el);
    return () => ro.disconnect();
    // the chart box only exists once data has loaded (a skeleton shows before), so measure then
  }, [loading, error]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .campaignTrends(dateRange)
      .then((d) => {
        setTrends(d.trends);
        setCampaign("Aggregate");
      })
      .catch((e) => setError(e ?? true))
      .finally(() => setLoading(false));
  }, [dateRange, attempt]);

  const [shownTrends, busy] = useStale(trends, loading);
  const campaignNames = shownTrends ? Object.keys(shownTrends) : [];
  const current = shownTrends?.[campaign];
  const dates = current?.daily.map((d) => d.date.slice(5)) ?? [];
  const target: (number | null)[] = current?.daily.map((d) => d[metric] ?? null) ?? [];
  const vals = target.filter((v): v is number => v !== null);

  const m = METRICS.find((x) => x.id === metric)!;
  const H = size.h;
  const pad = { l: 64, r: 16, t: 24, b: 36 };
  const targetMax = vals.length ? niceMax(Math.max(...vals)) : 1;
  // what is drawn: the series and axis morph to each new metric / campaign
  const [data, max] = useTweenedSeries(target, targetMax);
  const x = (i: number) => pad.l + (i * (w - pad.l - pad.r)) / Math.max(dates.length - 1, 1);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);

  const segs: string[] = [];
  let cur = "";
  data.forEach((v, i) => {
    if (v === null) { if (cur) segs.push(cur); cur = ""; }
    else cur += `${cur ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
  });
  if (cur) segs.push(cur);
  const area =
    segs.length === 1 && vals.length === data.length
      ? `${segs[0]}L${x(data.length - 1)},${H - pad.b}L${x(0)},${H - pad.b}Z`
      : null;

  useGSAP(
    () => {
      if (window.matchMedia(REDUCE).matches || !svg.current) return;
      const tl = gsap.timeline();
      svg.current.querySelectorAll<SVGPathElement>("[data-line]").forEach((p) => {
        const len = p.getTotalLength();
        tl.fromTo(
          p,
          { strokeDasharray: len, strokeDashoffset: len },
          { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" },
          0
        );
      });
      tl.fromTo("[data-area]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: "power1.out" }, 0.3);
      tl.fromTo("[data-dot]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.04 }, 0.35);
      tl.fromTo("[data-grid]", { autoAlpha: 0.4 }, { autoAlpha: 1, duration: 0.4 }, 0);
    },
    { dependencies: [vals.length > 0], scope: svg }
  );

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left - pad.l) / (w - pad.l - pad.r)) * (dates.length - 1));
    setHover(Math.max(0, Math.min(dates.length - 1, i)));
  };

  const additive = ["spend", "conversions", "impressions", "clicks"].includes(metric);
  const periodTotal = additive ? (current?.period_total[metric] ?? null) : null;
  const hv = hover !== null ? target[hover] : null;
  const dv = hover !== null ? data[hover] : null;
  const tip = hover !== null && dv !== null ? { left: x(hover), top: y(dv) } : null;
  // the tooltip fades out where it was, not at the corner
  const lastTip = useRef({ left: 0, top: 0 });
  if (tip) lastTip.current = tip;
  const lastDay = useRef<{ i: number; v: number } | null>(null);
  if (hover !== null && hv !== null) lastDay.current = { i: hover, v: hv };

  // every date fits once there is room for it; otherwise the original every-5th rule
  const allDates = dates.length > 0 && (w - pad.l - pad.r) / dates.length >= 56;

  if (loading && !shownTrends) {
    return (
      <div data-reveal className="dv-surface flex min-w-0 flex-col p-6 sm:p-8">
        <div className="h-10 w-80 max-w-full animate-pulse rounded-[12px] bg-surface" />
        <div className="mt-8 h-72 animate-pulse rounded-[12px] bg-surface" />
      </div>
    );
  }

  if (error) return <ErrorState what="your trend data" error={error} onRetry={() => setAttempt((a) => a + 1)} minH={420} className="min-w-0" />;

  return (
    <div data-reveal data-busy={busy} className="dv-surface min-w-0 p-4 sm:p-6 lg:p-8">
      {/* Controls, secondary to the chart: scope (period, campaign) left, metric right */}
      <div className="flex flex-wrap items-center gap-3">
        {controls}
        {controls && <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-[var(--dv-line-strong)] sm:block" />}
        <Select
          label="Campaign"
          value={campaign}
          onChange={setCampaign}
          placeholder="Select a campaign"
          options={campaignNames.map((name) => ({ value: name, label: name === "Aggregate" ? "All Campaigns" : name }))}
          className="w-full sm:w-[240px]"
          menuClassName="sm:min-w-[300px]"
        />
        <div role="group" aria-label="Metric" data-thumb className="dv-seg dv-seg-lg lg:ml-auto">
          <SlideThumb active="[aria-pressed='true']" dep={metric} />
          {METRICS.map((x) => (
            <button key={x.id} type="button" aria-pressed={metric === x.id} onClick={() => setMetric(x.id)}>
              {x.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary beside the chart: what is shown, its figure, its scope */}
      <div className="mt-8 grid gap-6 lg:grid-cols-[224px_minmax(0,1fr)] lg:gap-8">
        <div className="dv-rule flex flex-col lg:border-r lg:py-6 lg:pr-8">
          <h3 className="text-[15px] font-semibold leading-6">Daily trend</h3>
          <p className="dv-d">{dates.length} days</p>
          <div className="mt-6 lg:my-auto">
            <p className="dv-k">{m.label}</p>
            <p className="mt-2 flex min-h-12 items-baseline" aria-live="polite">
              {(hv ?? periodTotal) !== null ? (
                // one number that glides between the hovered day and the period total
                <span className="dv-fig-lead text-[40px] sm:text-[44px]"><AnimatedNumber value={(hv ?? periodTotal)!} format={m.format} /></span>
              ) : (
                <span className="dv-d">{vals.length ? "Hover the chart for daily values" : ""}</span>
              )}
            </p>
            <p className="dv-d mt-2">{hv !== null ? dates[hover!] : periodTotal !== null ? "period total" : ""}</p>
          </div>
        </div>

        <div ref={box} className="relative h-[280px] w-full min-w-0 overflow-x-clip sm:h-[340px]">
          {vals.length === 0 ? (
            <StateCard
              kind="empty"
              size="sm"
              className="absolute inset-0 rounded-[12px] bg-[var(--dv-subtle)]"
              title="Nothing to chart yet"
              body="There's no daily data for this metric in these dates. Try another metric or campaign, or a longer date range."
            />
          ) : (
            <>
              <svg
                ref={svg}
                width={w}
                height={H}
                role="img"
                aria-label={`${m.label} by day`}
                onPointerMove={onMove}
                onPointerLeave={() => setHover(null)}
                className="absolute inset-0 block touch-none select-none"
              >
                <defs>
                  {/* area: indigo fading down, with the landing's film grain inside it */}
                  <linearGradient id={`${gid}-a`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#373b8b" stopOpacity="0.16" />
                    <stop offset="0.45" stopColor="#6f86c8" stopOpacity="0.05" />
                    <stop offset="0.8" stopColor="#b9cff0" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id={`${gid}-f`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#fff" stopOpacity="1" />
                    <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
                  </linearGradient>
                  <mask id={`${gid}-m`}>
                    <rect x="0" y="0" width={w} height={H} fill={`url(#${gid}-f)`} />
                  </mask>
                  {area && (
                    <clipPath id={`${gid}-c`}>
                      <path d={area} />
                    </clipPath>
                  )}
                  <filter id={`${gid}-g`} x="0" y="0" width="100%" height="100%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
                    <feColorMatrix values="0 0 0 0 0.17  0 0 0 0 0.18  0 0 0 0 0.44  0 0 0 1.6 -0.62" />
                  </filter>
                </defs>
                <g data-grid>
                  {[0, 0.25, 0.5, 0.75, 1].map((k) => (
                    <g key={k}>
                      <line
                        x1={pad.l} x2={w - pad.r} y1={y(max * k)} y2={y(max * k)}
                        stroke={k === 0 ? "rgb(35 36 46 / 0.14)" : "rgb(35 36 46 / 0.08)"}
                        strokeDasharray={k === 0 ? undefined : "2 4"}
                      />
                      <text x={pad.l - 16} y={y(max * k) + 4} textAnchor="end" className="fill-[var(--dv-text-2)] text-[12px] tabular-nums">
                        {axis(metric, max * k)}
                      </text>
                    </g>
                  ))}
                </g>
                {dates.map((d, i) =>
                  (allDates || i % 5 === 0 || i === dates.length - 1) ? (
                    <text key={d} x={x(i)} y={H - 10} textAnchor="middle" className={`text-[12px] tabular-nums transition-colors ${hover === i ? "fill-ink font-medium" : "fill-[var(--dv-text-2)]"}`}>
                      {d}
                    </text>
                  ) : null
                )}
                {area && (
                  <g data-area>
                    <path d={area} fill={`url(#${gid}-a)`} />
                    <rect x="0" y="0" width={w} height={H} filter={`url(#${gid}-g)`} clipPath={`url(#${gid}-c)`} mask={`url(#${gid}-m)`} opacity="0.4" />
                  </g>
                )}
                <line
                  x1={0} x2={0} y1={pad.t} y2={H - pad.b}
                  stroke="rgb(55 59 139 / 0.25)"
                  style={{ transform: `translateX(${tip ? tip.left : lastTip.current.left}px) scaleY(${tip ? 1 : 0})`, transformOrigin: `0px ${H - pad.b}px`, transition: "transform 220ms cubic-bezier(0.22,1,0.36,1)" }}
                />
                <circle
                  cx={0} cy={0} r={10} fill="rgb(55 59 139 / 0.12)"
                  style={{ transform: `translate(${(tip ?? lastTip.current).left}px, ${(tip ?? lastTip.current).top}px) scale(${tip ? 1 : 0})`, transition: "transform 180ms cubic-bezier(0.22,1,0.36,1)" }}
                />
                {segs.map((d, i) => (
                  <path key={i} data-line d={d} fill="none" stroke="#373b8b" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                ))}
                {data.map((v, i) =>
                  v === null ? (
                    <circle key={i} data-dot cx={x(i)} cy={H - pad.b} r="3" fill="none" stroke="rgb(35 36 46 / 0.3)" strokeDasharray="2 2" />
                  ) : (
                    <g key={i} data-dot>
                      <circle
                        cx={x(i)}
                        cy={y(v)}
                        r={hover === i ? 5.5 : 3}
                        fill={hover === i ? "#373b8b" : "#fdfdfe"}
                        stroke={hover === i ? "#fdfdfe" : "#373b8b"}
                        strokeWidth={hover === i ? 2.5 : 1.5}
                        style={{ transition: "r 160ms cubic-bezier(0.22,1,0.36,1), fill 160ms, stroke 160ms" }}
                      />
                    </g>
                  )
                )}
              </svg>
              <div
                aria-hidden="true"
                className="dv-float pointer-events-none absolute left-0 top-0 z-10 whitespace-nowrap rounded-[12px] px-3 py-2 text-left tabular-nums"
                style={{
                  transform: `translate(calc(${(tip ?? lastTip.current).left}px - 50%), calc(${(tip ?? lastTip.current).top}px - 100% - ${tip ? 18 : 12}px))`,
                  clipPath: tip ? "inset(-24px -24px -40px -24px round 12px)" : "inset(100% -24px 0 -24px round 12px)",
                  visibility: tip || lastDay.current ? "visible" : "hidden",
                  transition: "transform 160ms cubic-bezier(0.22,1,0.36,1), clip-path 220ms cubic-bezier(0.22,1,0.36,1)",
                }}
              >
                {lastDay.current ? (
                  <>
                    <span className="block text-[12px] leading-4 dv-t-2">{dates[lastDay.current.i]}</span>
                    <span className="mt-0.5 block text-[15px] font-semibold leading-5">{formatNum(lastDay.current.v, m.format)}</span>
                  </>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}