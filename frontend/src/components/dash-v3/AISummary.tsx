"use client";

import { useEffect, useId, useState } from "react";
import { api } from "@/lib/dashboard-api";
import { SmoothHeight, useStale } from "./motion";
import { ErrorState, StateCard } from "./ErrorState";

function parseInsight(text: string) {
  // Split "**Label:** rest" into bold label + body
  const match = text.match(/^\*\*(.+?)\*\*:?\s*([\s\S]*)/);
  if (!match) return { label: null, body: text };
  return { label: match[1], body: match[2] };
}

export function AISummary({ dateRange }: { dateRange: string }) {
  const [insights, setInsights] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0); // Try again re-runs the request
  const [open, setOpen] = useState<number[]>([]);
  const uid = useId();

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .spendAnalysis(dateRange)
      .then((d) => setInsights(d.insights ?? []))
      .catch((e) => setError(e ?? true))
      .finally(() => setLoading(false));
  }, [dateRange, attempt]);

  const [shown, busy] = useStale(loading ? null : insights, loading);
  if (!shown) {
    return (
      <div data-reveal className="dv-surface p-6">
        <div className="h-5 w-32 animate-pulse rounded bg-surface" />
        <div className="mt-6 flex flex-col gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-surface" />
          ))}
        </div>
      </div>
    );
  }

  if (error) return <ErrorState what="the AI insights" error={error} onRetry={() => setAttempt((a) => a + 1)} minH={320} />;
  if (shown.length === 0) {
    return (
      <StateCard
        kind="empty"
        minH={320}
        title="No insights for this period yet"
        body="Insights are written from the account's spend and results. Once there's activity in these dates, the agents' reading of it shows here."
      />
    );
  }

  // Group by what the insight's own label says; within a group the original order holds.
  const items = shown.map((text, i) => ({ i, ...parseInsight(text) }));
  const groups = [
    { key: "good", title: "What's working", tone: "dv-t-positive", items: items.filter((x) => x.label && /winning/i.test(x.label)) },
    { key: "watch", title: "Needs attention", tone: "dv-t-accent", items: items.filter((x) => !(x.label && /winning/i.test(x.label))) },
  ].filter((g) => g.items.length > 0);
  const toggle = (i: number) => setOpen((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]));

  return (
    <section data-reveal data-busy={busy} aria-labelledby={`${uid}-title`} className="dv-surface flex flex-col overflow-hidden">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 p-6 pb-4">
        <h3 id={`${uid}-title`} className="text-[20px] font-semibold leading-7 tracking-[-0.02em]">AI Insights</h3>
        <p className="dv-d">Generated from your account data</p>
      </header>

      {groups.map((g) => (
        <div key={g.key} className="dv-rule border-t pb-2">
          <h4 className="flex items-baseline justify-between px-6 pb-1 pt-4">
            <span className={`text-[13px] font-semibold leading-5 ${g.tone}`}>{g.title}</span>
            <span className="dv-d">{g.items.length} {g.items.length === 1 ? "insight" : "insights"}</span>
          </h4>
          <ul>
            {g.items.map((x, n) => {
              const isOpen = open.includes(x.i);
              const bodyId = `${uid}-insight-${x.i}`;
              return (
                <SmoothHeight as="li" dep={isOpen} key={x.i} data-open={isOpen} className="dv-row relative">
                  {/* one inset hairline between rows; the group rule above stays full width */}
                  {n > 0 && <span aria-hidden="true" className="absolute inset-x-6 top-0 h-px bg-[var(--dv-line)]" />}
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={bodyId}
                    onClick={() => toggle(x.i)}
                    className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 px-6 text-left"
                  >
                    <span className="min-w-0 py-4">
                      <span className="block text-[15px] font-semibold leading-6 text-ink">{x.label?.replace(/:$/, "")}</span>
                      <span id={bodyId} className={`mt-1 block text-[14px] leading-[22px] dv-t-2 ${isOpen ? "" : "dv-clamp"}`}>
                        {x.body}
                      </span>
                    </span>
                    <span aria-hidden="true" className="pt-4">
                      <span className="grid size-6 place-items-center dv-t-2">
                        <svg viewBox="0 0 16 16" className="dv-chev size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m4 6 4 4 4-4" />
                        </svg>
                      </span>
                    </span>
                  </button>
                </SmoothHeight>
              );
            })}
          </ul>
        </div>
      ))}
      <div className="flex-1" />
    </section>
  );
}